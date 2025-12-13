import asyncio
import contextlib
import json
import random
import time
from typing import List, Set

import spiderrock_pb2
import websockets

# Generate universe
OPTIONS_UNIVERSE = []
for i in range(50):
    # MEOW 24 Jan 01 Call Strike ...
    strike = 100 + i * 5
    sym = f"MEOW240101C{strike}"
    OPTIONS_UNIVERSE.append(sym)

SUPPORTED_TICKERS: List[str] = OPTIONS_UNIVERSE
DEFAULT_TICKERS: List[str] = OPTIONS_UNIVERSE[:5]


async def quote_publisher(websocket, active_tickers: Set[str], stop_event: asyncio.Event):
    """Continuously send quotes for the currently active ticker set."""
    try:
        while not stop_event.is_set():
            tickers_pool = list(active_tickers) or DEFAULT_TICKERS
            if not tickers_pool:
                await asyncio.sleep(0.1)
                continue

            ticker_choice = random.choice(tickers_pool)

            quote = spiderrock_pb2.StockBookQuote()
            ticker_key = quote._ticker_key
            ticker_key.ticker = ticker_choice
            ticker_key.type = "Option" # Changed to Option

            price_base = random.uniform(1, 50) # Options logic
            quote.bid_price = price_base
            quote.ask_price = price_base + random.uniform(0.01, 0.2)
            quote.bid_size = random.randint(1, 100)
            quote.ask_size = random.randint(1, 100)
            quote.last_price = price_base + random.uniform(-0.05, 0.05)
            quote.volume = random.randint(10, 1000)
            quote.timestamp = int(time.time() * 1000)
            
            # ... (rest same, serialize)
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
    active_tickers: Set[str] = set() # Start empty? Or default. Let's start with DEFAULT.
    # Actually user might want empty start if they select via UI.
    # But current code sets default.
    active_tickers = set(DEFAULT_TICKERS) 
    
    stop_event = asyncio.Event()
    publisher_task = asyncio.create_task(quote_publisher(websocket, active_tickers, stop_event))

    # Send initial ack
    await websocket.send(format_ack(active_tickers, DEFAULT_TICKERS, []))

    try:
        async for raw_message in websocket:
            if isinstance(raw_message, bytes):
                continue

            try:
                payload = json.loads(raw_message)
            except json.JSONDecodeError:
                continue

            if payload.get("type") != "subscribe":
                continue

            requested = {ticker.upper() for ticker in payload.get("tickers", [])}
            
            if "ALL_SYMBOLS" in requested:
                print("Sending UNIVERSE definitions...")
                import struct
                
                for sym in OPTIONS_UNIVERSE:
                    # Pad symbol to 22 bytes
                    raw_sym = sym.encode('ascii').ljust(22, b'\0')
                    
                    # 50 dummy options
                    # inst_id needed. Let's derive from symbol index or just random?
                    # We can find index in list.
                    idx = OPTIONS_UNIVERSE.index(sym)
                    inst_id = 9000 + idx
                    
                    # Header: length=90 (360 bytes), type=19 (InstrumentDef), publisher_id=1, instrument_id=..., ts=0
                    header = struct.pack("<BBHIQ", 90, 19, 1, inst_id, 0)
                    
                    # Body: 512 bytes
                    body = bytearray(512)
                    
                    # Offset for raw_symbol.
                    # Rust test confirmed offset is 238 from start of struct (Header+Body).
                    # Header is 16 bytes. So body offset is 238 - 16 = 222.
                    struct.pack_into("22s", body, 222, raw_sym)
                    
                    full_record = header + body
                    
                    msg_len = len(full_record)
                    length_str = f"{msg_len:<11}".encode("ascii")
                    # Send with \r\nD
                    await websocket.send(b"\r\nD" + length_str + full_record)
                    
                accepted = {"ALL_SYMBOLS"}
                rejected = set()
            else:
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
