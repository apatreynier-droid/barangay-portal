"""Repair priority for pothole reports, using a priority queue (min-heap).

Ranking rules, in order:

1. Most potholes first. The administrator's confirmed count is used when there
   is one; otherwise the AI detection count (0 when detection did not finish).
2. Then the oldest report first.
3. Then the lowest record ID, so equal reports always come out the same way.

``heapq`` keeps the smallest item at the front, so the pothole count is stored
as a negative number to make the largest count come out first.

Adding or removing one report takes O(log n) time.
"""

from __future__ import annotations

import heapq
from collections.abc import Iterable, Mapping
from datetime import datetime

#: Reports still waiting for repair work to start.
WAITING_STATUSES = ("pending", "verified")

_HeapEntry = tuple[int, datetime, int, Mapping[str, object]]


def pothole_count(report: Mapping[str, object]) -> int:
    """The count a report is ranked by."""
    for column in ("verified_defect_count", "detection_count"):
        value = report[column]
        if value is not None:
            return int(value)
    return 0


class PotholePriorityQueue:
    """Hands out pothole reports from the most to the least urgent."""

    def __init__(self, reports: Iterable[Mapping[str, object]] = ()) -> None:
        self._heap: list[_HeapEntry] = [self._entry(report) for report in reports]
        heapq.heapify(self._heap)

    @staticmethod
    def _entry(report: Mapping[str, object]) -> _HeapEntry:
        # IDs are unique, so the report itself is never compared.
        return (-pothole_count(report), report["reported_at"], report["id"], report)

    def __len__(self) -> int:
        return len(self._heap)

    def push(self, report: Mapping[str, object]) -> None:
        heapq.heappush(self._heap, self._entry(report))

    def pop(self) -> Mapping[str, object]:
        """Remove and return the most urgent report (IndexError when empty)."""
        return heapq.heappop(self._heap)[-1]
