"""First-in, first-out (FIFO) queue for pending document requests.

Requests are added at the back in the order they were submitted and taken from
the front, so the resident who has waited longest is first in line.

``deque`` adds to the back and removes from the front in O(1) time. (A plain
list needs O(n) time to remove its first item.)
"""

from __future__ import annotations

from collections import deque
from collections.abc import Iterable
from typing import Generic, TypeVar

Item = TypeVar("Item")


class RequestQueue(Generic[Item]):
    """The first item added is the first item removed."""

    def __init__(self, items: Iterable[Item] = ()) -> None:
        """``items`` must already be in arrival order (oldest first)."""
        self._items: deque[Item] = deque(items)

    def __len__(self) -> int:
        return len(self._items)

    def enqueue(self, item: Item) -> None:
        """Add an item to the back of the line."""
        self._items.append(item)

    def dequeue(self) -> Item:
        """Remove and return the front item (IndexError when empty)."""
        return self._items.popleft()
