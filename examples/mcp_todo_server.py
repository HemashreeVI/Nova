"""A tiny MCP server: a to-do list. It shows the OTHER side of MCP (the server), and Nova's tests use it.

Run it on its own to poke at it with the MCP Inspector:
    npx @modelcontextprotocol/inspector python examples/mcp_todo_server.py

Each tool tells clients how risky it is, using MCP "annotations":
    list_todos   read_only_hint=True    -> only looks, never changes anything (Nova runs it right away)
    add_todo     (no hint)              -> changes things (Nova asks you first, unless you mark it safe)
    clear_todos  destructive_hint=True  -> deletes things (Nova ALWAYS asks you first)
"""
import json
import os
from pathlib import Path

from mcp.server.mcpserver import MCPServer
from mcp.types import ToolAnnotations

TODO_FILE = Path(os.environ.get("TODO_FILE", Path(__file__).resolve().parent.parent / "data" / "todos.json"))

server = MCPServer("todo", instructions="A simple to-do list.")


def _load() -> list[str]:
    try:
        return json.loads(TODO_FILE.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        return []


def _save(items: list[str]):
    TODO_FILE.parent.mkdir(parents=True, exist_ok=True)
    TODO_FILE.write_text(json.dumps(items, indent=2), encoding="utf-8")


@server.tool(annotations=ToolAnnotations(read_only_hint=True))
def list_todos() -> str:
    """List everything on the to-do list."""
    items = _load()
    if not items:
        return "The to-do list is empty."
    return "To-do list: " + "; ".join(f"{i}. {item}" for i, item in enumerate(items, 1))


@server.tool()
def add_todo(item: str) -> str:
    """Add one item to the to-do list."""
    item = item.strip()
    if not item:
        return "Nothing to add."
    items = _load()
    items.append(item)
    _save(items)
    return f"Added '{item}'. The list has {len(items)} items."


@server.tool(annotations=ToolAnnotations(destructive_hint=True))
def clear_todos() -> str:
    """Delete every item on the to-do list."""
    count = len(_load())
    _save([])
    return f"Cleared {count} items."


if __name__ == "__main__":
    server.run("stdio")
