import { useMemo } from "react";
import katex from "katex";

/**
 * Renders a LaTeX mathematical expression using KaTeX.
 *
 * @param {object} props
 * @param {string} props.latex - Valid LaTeX string to render.
 * @param {boolean} [props.displayMode=false] - Render as block display math when true.
 * @param {string} [props.className=""] - Optional extra CSS classes.
 */
export function MathFormula({ latex, displayMode = false, className = "" }) {
  const renderedHtml = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return null;
    }
  }, [latex, displayMode]);

  if (renderedHtml === null) {
    return <code className={`text-sm text-[#0C4A6E] ${className}`}>{latex}</code>;
  }

  const Tag = displayMode ? "div" : "span";
  return (
    <Tag
      className={className}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
