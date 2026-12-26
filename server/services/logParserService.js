const TIMESTAMP_REGEX =
  /\b(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?|\d{2}:\d{2}:\d{2}(?:\.\d+)?)\b/;
const ERROR_LEVEL_REGEX = /\b(ERROR|FATAL|CRITICAL|EXCEPTION|UNHANDLED|TYPEERROR|REFERENCEERROR|SYNTAXERROR)\b/i;
const WARN_LEVEL_REGEX = /\b(WARN|WARNING|DEPRECATED)\b/i;
const STACK_LINE_REGEX = /^\s+at\s+.+|^\s*File\s+".+",\s+line\s+\d+/;

function normalizeSignature(line) {
  return line
    .replace(TIMESTAMP_REGEX, '<TS>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<UUID>')
    .replace(/\b0x[0-9a-f]+\b/gi, '<HEX>')
    .replace(/\d+/g, '<N>')
    .trim()
    .slice(0, 220);
}

export function parseErrorLogText(rawText = '') {
  const lines = rawText.split(/\r?\n/);
  const errorGroups = new Map();
  const warnings = [];
  const stackTraces = [];
  const timestamps = new Set();

  let currentStack = [];

  const flushStack = () => {
    if (currentStack.length > 0) {
      stackTraces.push(currentStack.slice(0, 20).join('\n'));
      currentStack = [];
    }
  };

  let errorCount = 0;
  let warningCount = 0;

  for (const line of lines) {
    const tsMatch = line.match(TIMESTAMP_REGEX);
    if (tsMatch && timestamps.size < 200) {
      timestamps.add(tsMatch[1]);
    }

    if (STACK_LINE_REGEX.test(line)) {
      currentStack.push(line);
      continue;
    } else if (currentStack.length > 0) {
      flushStack();
    }

    if (ERROR_LEVEL_REGEX.test(line)) {
      errorCount += 1;
      const sig = normalizeSignature(line);
      const existing = errorGroups.get(sig) || {
        signature: sig,
        sample: line.trim().slice(0, 300),
        count: 0,
        firstSeen: tsMatch ? tsMatch[1] : null,
        lastSeen: tsMatch ? tsMatch[1] : null,
      };
      existing.count += 1;
      if (tsMatch) existing.lastSeen = tsMatch[1];
      errorGroups.set(sig, existing);
    } else if (WARN_LEVEL_REGEX.test(line)) {
      warningCount += 1;
      if (warnings.length < 20) {
        warnings.push(line.trim().slice(0, 250));
      }
    }
  }

  flushStack();

  const groupedErrors = [...errorGroups.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);

  return {
    summary: {
      totalLines: lines.length,
      errorCount,
      warningCount,
      uniqueErrorGroups: errorGroups.size,
      stackTraceBlocks: stackTraces.length,
    },
    groupedErrors,
    warnings,
    stackTraces: stackTraces.slice(0, 10),
    timestamps: [...timestamps].slice(0, 30),
  };
}
