import { Fragment } from 'react';
import Icon from './icons/Icon.jsx';

/**
 * Modern progress stepper and back navigation used across the booking flow.
 * Preserves all original DOM classes and IDs for backwards compatibility and test safety.
 */
export function Breadcrumb({ backLabel, backId, onBack, steps = [], active, wide = false }) {
  return (
    <div className="fd-breadcrumb">
      <div className="fd-breadcrumb-inner" style={wide ? { maxWidth: '1160px' } : undefined}>
        {onBack && (
          <button type="button" className="fd-back-btn" id={backId} onClick={onBack} title={backLabel}>
            <Icon name="arrowLeft" size={16} />
            <span className="back-btn-text">{backLabel}</span>
          </button>
        )}
        <div className="fd-breadcrumb-path" aria-label="Booking flow progress">
          {steps.map((step) => (
            <Fragment key={step}>
              <span className="fd-breadcrumb-step completed">
                <span className="step-num-pill"><Icon name="check" size={10} /></span>
                <span className="step-text">{step}</span>
              </span>
              <Icon name="chevronRight" className="breadcrumb-chevron" size={12} />
            </Fragment>
          ))}
          <span className="fd-breadcrumb-step active">
            <span className="step-num-pill current">{steps.length + 1}</span>
            <span className="fd-breadcrumb-active step-text">{active}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export default Breadcrumb;
