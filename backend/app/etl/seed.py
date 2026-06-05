"""
Mediko Knowledge — Database Seeder.

Reads the allocated datasets and populates the PostgreSQL tables.

Expected dataset locations (relative to project root):
    Data/medicine_details.csv   → drugs + drug_compositions
    Data/DDI_data.csv           → drug_interactions
    Data/meddra_all_se.tsv.gz   → drug_side_effects

Usage:
    python -m app.etl.seed          # run from backend/
    python -m app.etl.seed --dry    # preview counts without writing
"""

from __future__ import annotations

import asyncio
import sys
import uuid
from pathlib import Path

import pandas as pd
import structlog
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory, engine
from app.db.base import Base
from app.models.drug import Drug, DrugComposition, DrugInteraction, DrugSideEffect

logger = structlog.get_logger(__name__)

DATA_DIR = Path(__file__).resolve().parents[3] / "Data"


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────


def _parse_composition(raw: str) -> list[dict]:
    """Parse a composition string like 'Paracetamol(500mg) + Caffeine(30mg)'."""
    parts: list[dict] = []
    for segment in raw.split("+"):
        segment = segment.strip()
        if not segment:
            continue
        # Try to split "Name(AmountUnit)"
        if "(" in segment and segment.endswith(")"):
            name, rest = segment.rsplit("(", 1)
            rest = rest.rstrip(")")
            # Separate numeric amount from unit
            amount_str = ""
            unit = ""
            for i, ch in enumerate(rest):
                if ch.isdigit() or ch == ".":
                    amount_str += ch
                else:
                    unit = rest[i:]
                    break
            parts.append({
                "component_name": name.strip(),
                "amount": float(amount_str) if amount_str else None,
                "unit": unit.strip() or None,
            })
        else:
            parts.append({"component_name": segment, "amount": None, "unit": None})
    return parts


# ──────────────────────────────────────────────────────────────────────────────
# Seeders
# ──────────────────────────────────────────────────────────────────────────────


async def seed_drugs(session: AsyncSession) -> dict[str, uuid.UUID]:
    """Seed the ``drugs`` and ``drug_compositions`` tables.

    Returns a mapping of ``generic_name.upper() → drug.id`` for downstream use.
    """
    csv_path = DATA_DIR / "medicine_details.csv"
    if not csv_path.exists():
        logger.warning("seed_drugs_skip", reason=f"{csv_path} not found")
        return {}

    df = pd.read_csv(csv_path)
    logger.info("seed_drugs_start", rows=len(df))

    name_to_id: dict[str, uuid.UUID] = {}
    count = 0

    for _, row in df.iterrows():
        generic = str(row.get("generic_name", row.get("salt_composition", ""))).strip()
        brand = str(row.get("brand_name", row.get("medicine_name", ""))).strip()
        if not generic or generic == "nan":
            continue

        key = generic.upper()
        if key in name_to_id:
            continue  # deduplicate

        drug_id = uuid.uuid4()
        drug = Drug(
            id=drug_id,
            brand_name=brand if brand and brand != "nan" else generic,
            generic_name=generic,
            drug_class=str(row.get("therapeutic_class", "")) or None,
        )
        session.add(drug)
        name_to_id[key] = drug_id

        # Compositions
        comp_raw = str(row.get("salt_composition", row.get("composition", "")))
        if comp_raw and comp_raw != "nan":
            for comp in _parse_composition(comp_raw):
                session.add(DrugComposition(
                    parent_drug_id=drug_id, **comp
                ))

        count += 1
        if count % 500 == 0:
            await session.flush()

    await session.flush()
    logger.info("seed_drugs_complete", drugs=count)
    return name_to_id


async def seed_interactions(
    session: AsyncSession, name_to_id: dict[str, uuid.UUID]
) -> int:
    """Seed the ``drug_interactions`` table from DDI_data.csv."""
    csv_path = DATA_DIR / "DDI_data.csv"
    if not csv_path.exists():
        logger.warning("seed_interactions_skip", reason=f"{csv_path} not found")
        return 0

    df = pd.read_csv(csv_path)
    logger.info("seed_interactions_start", rows=len(df))

    count = 0
    seen_pairs: set[tuple[str, str]] = set()

    for _, row in df.iterrows():
        drug_a = str(row.get("Drug_A", row.get("drug_a", ""))).strip().upper()
        drug_b = str(row.get("Drug_B", row.get("drug_b", ""))).strip().upper()

        if drug_a not in name_to_id or drug_b not in name_to_id:
            continue
        pair = (min(drug_a, drug_b), max(drug_a, drug_b))
        if pair in seen_pairs:
            continue
        seen_pairs.add(pair)

        severity_raw = str(row.get("Severity", row.get("severity", "moderate"))).strip().lower()
        if severity_raw not in ("mild", "moderate", "severe", "contraindicated"):
            severity_raw = "moderate"

        explanation = str(row.get("Description", row.get("description", "No description")))

        session.add(DrugInteraction(
            drug_a_id=name_to_id[drug_a],
            drug_b_id=name_to_id[drug_b],
            severity=severity_raw,
            explanation=explanation[:2000],
        ))
        count += 1
        if count % 500 == 0:
            await session.flush()

    await session.flush()
    logger.info("seed_interactions_complete", interactions=count)
    return count


async def seed_side_effects(
    session: AsyncSession, name_to_id: dict[str, uuid.UUID]
) -> int:
    """Seed the ``drug_side_effects`` table from meddra_all_se.tsv.gz."""
    tsv_path = DATA_DIR / "meddra_all_se.tsv.gz"
    if not tsv_path.exists():
        logger.warning("seed_side_effects_skip", reason=f"{tsv_path} not found")
        return 0

    df = pd.read_csv(
        tsv_path, sep="\t", compression="gzip",
        header=None, usecols=[0, 4],
        names=["drug_name", "side_effect"],
    )
    logger.info("seed_side_effects_start", rows=len(df))

    count = 0
    for _, row in df.iterrows():
        drug_key = str(row["drug_name"]).strip().upper()
        if drug_key not in name_to_id:
            continue

        session.add(DrugSideEffect(
            drug_id=name_to_id[drug_key],
            side_effect_name=str(row["side_effect"]).strip(),
        ))
        count += 1
        if count % 1000 == 0:
            await session.flush()

    await session.flush()
    logger.info("seed_side_effects_complete", side_effects=count)
    return count


# ──────────────────────────────────────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────────────────────────────────────


async def run_seed(dry_run: bool = False) -> None:
    """Execute the full seeding pipeline."""
    logger.info("seed_pipeline_start", data_dir=str(DATA_DIR), dry_run=dry_run)

    # Ensure pg_trgm extension exists
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS pg_trgm"))
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as session:
        async with session.begin():
            name_to_id = await seed_drugs(session)
            ix_count = await seed_interactions(session, name_to_id)
            se_count = await seed_side_effects(session, name_to_id)

            if dry_run:
                logger.info(
                    "seed_dry_run",
                    drugs=len(name_to_id),
                    interactions=ix_count,
                    side_effects=se_count,
                )
                await session.rollback()
            else:
                logger.info(
                    "seed_committed",
                    drugs=len(name_to_id),
                    interactions=ix_count,
                    side_effects=se_count,
                )


if __name__ == "__main__":
    dry = "--dry" in sys.argv
    asyncio.run(run_seed(dry_run=dry))
