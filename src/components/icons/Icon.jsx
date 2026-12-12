import { createElement } from 'react';
import { ICON_ELEMENTS } from './iconPaths.js';

/**
 * React replacement for the legacy `svgIcon()` helper.
 *
 * The SVG shell (viewBox, sizing, stroke defaults, aria-hidden) and the inner
 * element list are identical to the original implementation, so styling and
 * visual output are unchanged. Inner markup is rendered as real React elements
 * (no dangerouslySetInnerHTML).
 */
export function Icon({
  name,
  size = 18,
  className = '',
  strokeWidth = 2,
  fill = 'none',
  stroke = 'currentColor',
  ...rest
}) {
  const elements = ICON_ELEMENTS[name];
  if (!elements) return null;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...rest}
    >
      {elements.map(([tag, attributes], index) =>
        createElement(tag, { key: `${tag}-${index}`, ...attributes })
      )}
    </svg>
  );
}

export default Icon;
