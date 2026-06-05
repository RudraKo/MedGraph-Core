import React from 'react';
import { Badge } from './Badge';

interface SeverityBadgeProps {
  severity: string;
  className?: string;
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({
  severity,
  className = '',
}) => {
  const cleanSeverity = severity.trim().toLowerCase();

  const getVariant = () => {
    switch (cleanSeverity) {
      case 'mild':
        return 'green';
      case 'moderate':
        return 'yellow';
      case 'severe':
        return 'red';
      case 'contraindicated':
      case 'contraindication':
        return 'rose';
      default:
        return 'gray';
    }
  };

  return (
    <Badge
      label={severity}
      variant={getVariant()}
      className={className}
    />
  );
};
