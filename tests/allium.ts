/**
 * Reading an Allium module as text: its clauses and its figures.
 *
 * Two tests compare what this game's modules say with what a package ships,
 * `platformSpecs.test.ts` for the platform's and `engineSpecs.test.ts` for the
 * engine's, and both read a module the same way. This is not a parser. It
 * reads the two shapes those comparisons need and nothing else, and
 * `just check-specs` is what says a module is well formed.
 */

/** How a clause body reads once the shape of the comment is taken off it. */
function flatten(body: readonly string[]): string {
  return body
    .map((line) => line.trim().replace(/^--[ ]?/u, ''))
    .join(' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

/**
 * Every clause in a module, by the surface or contract stating it and its name.
 *
 * A body runs to the first line that is not a comment. The platform separates
 * the paragraphs of its longer clauses with lines that are exactly `--`, which
 * are part of the body and not the end of it.
 */
export function clauses(text: string): Map<string, string> {
  const found = new Map<string, string>();
  const lines = text.split('\n');
  let scope = '';

  for (const [index, line] of lines.entries()) {
    const opens = /^[ \t]*(?:surface|contract)[ \t]+(?<name>\w+)[ \t]*\{/u.exec(line);

    if (opens?.groups?.['name'] !== undefined) {
      scope = opens.groups['name'];
      continue;
    }

    const clause = /^[ \t]*@(?:guarantee|invariant)[ \t]+(?<name>\w+)[ \t]*$/u.exec(line);

    if (clause?.groups?.['name'] === undefined) {
      continue;
    }

    const body: string[] = [];

    for (const following of lines.slice(index + 1)) {
      if (!following.trim().startsWith('--')) {
        break;
      }
      body.push(following);
    }

    found.set(`${scope}.${clause.groups['name']}`, flatten(body));
  }

  return found;
}

/** Every figure a `config` block states as a number. `Duration` is not one. */
export function figures(text: string): Map<string, number> {
  const found = new Map<string, number>();
  const pattern =
    /^[ \t]*(?<name>\w+)[ \t]*:[ \t]*(?:Integer|Decimal)[ \t]*=[ \t]*(?<value>[0-9.]+)/gmu;

  for (const match of text.matchAll(pattern)) {
    if (match.groups?.['name'] !== undefined && match.groups['value'] !== undefined) {
      found.set(match.groups['name'], Number(match.groups['value']));
    }
  }

  return found;
}
