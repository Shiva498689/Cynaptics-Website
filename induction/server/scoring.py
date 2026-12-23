"""Trusted scoring. The report it builds is sent to the participant once and never stored."""
from pathlib import Path

import numpy as np

from evaluator.metrics import metrics, vectors


def score(truth: Path, predictions: Path, labels, seed, elapsed):
    y, p, split = vectors(truth, predictions, labels, seed, True)

    def part(mask):
        result = metrics(y[mask], p[mask], labels)
        per = result.pop("per_class")
        for key in ("precision", "recall"):
            result[key] = float(np.mean([v[key] for v in per.values()]))
        result.update(labels=labels, latency_ms=round(1000 * elapsed / len(y), 4))
        return result

    return part(split), part(~split)
