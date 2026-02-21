// Fix LaTeX backslash escaping in analysisHelpContent.ts
// In JS template literals, \f=formfeed, \b=backspace, \t=tab, \n=newline, etc.
// LaTeX commands like \frac, \bar, \text need \\ in template literals.

import { readFileSync, writeFileSync } from 'fs';

const file = 'src/components/analysisHelpContent.ts';
let src = readFileSync(file, 'utf8');

// LaTeX commands that need backslash escaping
// Match a single backslash followed by a LaTeX command name
// We must not touch already-doubled backslashes
const latexCommands = [
  'frac', 'dfrac', 'tfrac',
  'bar', 'hat', 'tilde', 'vec', 'dot', 'ddot', 'overline',
  'sqrt', 'sum', 'prod', 'int',
  'text', 'textbf', 'textit', 'textrm', 'mathrm', 'mathbf', 'mathcal',
  'mu', 'sigma', 'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon',
  'eta', 'theta', 'iota', 'kappa', 'lambda', 'nu', 'xi', 'pi', 'rho',
  'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega',
  'Sigma', 'Omega', 'Delta', 'Gamma', 'Lambda', 'Phi', 'Psi', 'Pi', 'Theta',
  'cdot', 'cdots', 'ldots', 'dots', 'quad', 'qquad',
  'times', 'div', 'pm', 'mp', 'circ',
  'leq', 'geq', 'neq', 'approx', 'equiv', 'sim', 'gg', 'll',
  'left', 'right', 'big', 'Big', 'bigg', 'Bigg',
  'binom', 'choose',
  'ln', 'log', 'exp', 'sin', 'cos', 'tan', 'min', 'max', 'lim', 'sup', 'inf',
  'infty', 'partial', 'nabla', 'forall', 'exists',
  'in', 'notin', 'subset', 'subseteq', 'cup', 'cap',
  'to', 'rightarrow', 'leftarrow', 'Rightarrow', 'Leftarrow',
];

// Build regex: match single \ (not preceded by another \) followed by a LaTeX command
// We need to handle this carefully because readFileSync gives us the raw file bytes
let count = 0;

for (const cmd of latexCommands) {
  // Match \ followed by the command, but NOT \\ followed by the command
  // Use negative lookbehind for another backslash
  const regex = new RegExp(`(?<!\\\\)\\\\${cmd}(?=[^a-zA-Z]|$)`, 'g');
  const matches = src.match(regex);
  if (matches) {
    count += matches.length;
    src = src.replace(regex, `\\\\${cmd}`);
  }
}

console.log(`Fixed ${count} backslash escapes`);
writeFileSync(file, src, 'utf8');
console.log('File saved.');

// Verify
const verify = readFileSync(file, 'utf8');
const idx = verify.indexOf('frac');
console.log('Bytes before first frac:', verify.charCodeAt(idx-2), verify.charCodeAt(idx-1));
console.log('Expected: 92 92 (two backslashes)');
