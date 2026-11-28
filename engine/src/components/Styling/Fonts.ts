const GetInlineStyles = (properties: Record<string, string>): string => {
  return Object.entries(properties)
    .map(([property, value]) => `${property}: ${value}`)
    .join("; ");
};

let isFontPixelApplied = false;
export const ApplyFontPixel = (): HTMLSpanElement | undefined => {
  if (isFontPixelApplied) return;
  const fontPixel = document.createElement("span");
  const styleProperties = {
    width: "1px",
    height: "1px",
    position: "absolute",
    top: "0",
    left: "0",
    opacity: "0",
    "pointer-events": "none",
    "user-select": "none",
    "z-index": "-1",
  };
  const inlineStyles = GetInlineStyles(styleProperties);
  fontPixel.style.cssText = inlineStyles;
  fontPixel.classList.add("SpicyLyricsFontPixel");
  const fontPixelString = `Aაا"1١`;
  fontPixel.innerHTML = `
<span style="font-weight: 900; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 800; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 700; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 600; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 500; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 400; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 300; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 200; ${inlineStyles}">${fontPixelString}</span>
<span style="font-weight: 100; ${inlineStyles}">${fontPixelString}</span>`.trim();
  document.body.appendChild(fontPixel);
  isFontPixelApplied = true;
  return fontPixel;
};
