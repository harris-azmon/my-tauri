import asyncio
import contextlib
import json
import random
import time
from typing import List, Set

import spiderrock_pb2
import websockets

SUPPORTED_TICKERS: List[str] = ["AAPL", "GOOG", "MSFT", "TSLA", "AMZN", "NVDA", "META", "NFLX", "UBER", "AMD"]
DEFAULT_TICKERS: List[str] = ["AAPL", "GOOG", "MSFT", "TSLA", "AMZN"]


async def quote_publisher(websocket, active_tickers: Set[str], stop_event: asyncio.Event):
    """Continuously send quotes for the currently active ticker set."""
    try:
        while not stop_event.is_set():
            tickers_pool = list(active_tickers) or DEFAULT_TICKERS
            ticker_choice = random.choice(tickers_pool)

            quote = spiderrock_pb2.StockBookQuote()
            ticker_key = quote._ticker_key
            ticker_key.ticker = ticker_choice
            ticker_key.type = "Equity"

            price_base = random.uniform(100, 2000)
            quote.bid_price = price_base
            quote.ask_price = price_base + random.uniform(0.01, 0.5)
            quote.bid_size = random.randint(100, 1000)
            quote.ask_size = random.randint(100, 1000)
            quote.last_price = price_base + random.uniform(-0.1, 0.1)
            quote.volume = random.randint(1000, 100000)
            quote.timestamp = int(time.time() * 1000)

            proto_bytes = quote.SerializeToString()
            msg_len = len(proto_bytes)

            header_signature = b"\r\nP"
            length_str = f"{msg_len:<11}".encode("ascii")
            full_message = header_signature + length_str + proto_bytes

            try:
                await websocket.send(full_message)
            except websockets.exceptions.ConnectionClosed:
                break

            await asyncio.sleep(0.01)
    finally:
        stop_event.set()


def format_ack(active_tickers: Set[str], accepted, rejected):
    return json.dumps(
        {
            "type": "subscription_ack",
            "accepted": sorted(accepted),
            "rejected": sorted(rejected),
            "active": sorted(active_tickers) or DEFAULT_TICKERS,
        }
    )


async def handler(websocket):
    print("Client connected")
    active_tickers: Set[str] = set(DEFAULT_TICKERS)
    stop_event = asyncio.Event()
    publisher_task = asyncio.create_task(quote_publisher(websocket, active_tickers, stop_event))

    # Send initial ack so clients know what is streaming
    await websocket.send(format_ack(active_tickers, DEFAULT_TICKERS, []))

    try:
        async for raw_message in websocket:
            if isinstance(raw_message, bytes):
                # Ignore binary commands from clients
                continue

            try:
                payload = json.loads(raw_message)
            except json.JSONDecodeError:
                continue

            if payload.get("type") != "subscribe":
                continue

            requested = {ticker.upper() for ticker in payload.get("tickers", [])}
            accepted = requested & set(SUPPORTED_TICKERS)
            rejected = requested - accepted

            active_tickers.clear()
            active_tickers.update(accepted)

            await websocket.send(format_ack(active_tickers, accepted, rejected))

    except websockets.exceptions.ConnectionClosed:
        print("Client disconnected")
    finally:
        stop_event.set()
        publisher_task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await publisher_task


async def main():
    async with websockets.serve(handler, "localhost", 8765):
        print("SpiderRock Mock Server running on ws://localhost:8765")
        await asyncio.Future()


if __name__ == "__main__":
    asyncio.run(main())
