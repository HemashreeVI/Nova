"""What Nova is plugged into: MCP tool servers (see nova/mcp_client.py)."""
from nova.tools import tool


@tool("List the outside tool servers (MCP plug-ins) you are connected to and what tools each one gives you.")
def mcp_status() -> str:
    from nova import mcp_client
    return mcp_client.describe()
