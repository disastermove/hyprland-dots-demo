// Sums for the launcher and the calculator, parsed here and never run as code.

/** The value of an arithmetic expression (+ - * / % and brackets), or
 * null when it is not one. Parsed here, never run as code. */
export function arithmetic(text) {
  const tokens = String(text).match(/\d+(?:\.\d+)?|[-+*/%()]|\S/g) || [];
  let i = 0;
  const peek = () => tokens[i];
  const number = () => {
    const t = tokens[i++];
    if (t === "-") { const v = number(); return v === null ? null : -v; }
    if (t === "(") { const v = sum(); if (tokens[i++] !== ")") return null; return v; }
    return /^\d/.test(t || "") ? parseFloat(t) : null;
  };
  const product = () => {
    let v = number();
    while (v !== null && ["*", "/", "%"].includes(peek())) {
      const op = tokens[i++], r = number();
      if (r === null) return null;
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (v !== null && ["+", "-"].includes(peek())) {
      const op = tokens[i++], r = product();
      if (r === null) return null;
      v = op === "+" ? v + r : v - r;
    }
    return v;
  };
  if (!tokens.length) return null;
  const v = sum();
  return v !== null && i === tokens.length && Number.isFinite(v) ? v : null;
}
