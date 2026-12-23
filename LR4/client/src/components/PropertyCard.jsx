import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { resolveTimeZone, formatDate, formatMoney, formatNumber } from '../utils/time.js';
import { DEAL_KIND_LABELS, PROPERTY_STATUS_LABELS, TYPE_LABELS, statusTone } from '../constants.js';
import { Badge, StatusBadge } from './ui.jsx';

const PropertyCard = ({
  property,
  badge = 'Realty',
  compact = false,
  showUpdated = true,
  className = '',
}) => {
  const { user } = useAuth();
  const [hovered, setHovered] = useState(false);
  const timeZone = resolveTimeZone(user);
  if (!property) return null;

  return (
    <article
      className={`property-card ${compact ? 'property-card--compact' : ''} ${hovered ? 'is-hovered' : ''} ${className}`.trim()}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <Link to={`/properties/${property._id}`} className="property-card__media">
        <img
          src={property.imageUrls?.[0] || '/properties/p1.jpg'}
          alt={property.title}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = '/properties/p1.jpg';
          }}
        />
        <span className="property-card__badge">{badge}</span>
        <StatusBadge status={property.status} labels={PROPERTY_STATUS_LABELS} tone={statusTone(property.status)} />
      </Link>
      <div className="property-card__body">
        <div className="property-card__meta">
          <span>{TYPE_LABELS[property.type] || property.type}</span>
          <span className="dot" />
          <span>{DEAL_KIND_LABELS[property.dealKind] || property.dealKind}</span>
        </div>
        <h3>
          <Link to={`/properties/${property._id}`}>{property.title}</Link>
        </h3>
        <p className="property-card__address">
          {property.city}, {property.address}
        </p>
        <div className="property-card__facts">
          <span>{property.rooms} комн.</span>
          <span>{formatNumber(property.areaSqm)} м²</span>
          {property.floor ? <span>{property.floor} этаж</span> : null}
        </div>
        <div className="property-card__footer">
          <div>
            <strong className="price">{formatMoney(property.price)}</strong>
            <small>
              {formatMoney(property.pricePerSqm || Math.round(property.price / property.areaSqm))} / м²
            </small>
          </div>
          <Link className="property-card__link" to={`/properties/${property._id}`}>
            Подробнее <span>→</span>
          </Link>
        </div>
        {showUpdated ? (
          <div className="property-card__updated">
            <Badge tone="neutral">Обновлено</Badge>
            <span>{formatDate(property.updatedAt, timeZone)}</span>
            <small>{timeZone}</small>
          </div>
        ) : null}
      </div>
    </article>
  );
};

export default PropertyCard;
