import asyncio
import websockets
import random
import time
import spiderrock_pb2

async def handler(websocket):
    print("Client connected")
    try:
        while True:
            # 1. Create a random StockBookQuote
            quote = spiderrock_pb2.StockBookQuote()
            
            # Setup TickerKey
            ticker_key = quote._ticker_key
            ticker_key.ticker = random.choice(["AAPL", "GOOG", "MSFT", "TSLA", "AMZN"])
            ticker_key.type = "Equity"
            
            # Random market data
            price_base = random.uniform(100, 2000)
            quote.bid_price = price_base
            quote.ask_price = price_base + random.uniform(0.01, 0.5)
            quote.bid_size = random.randint(100, 1000)
            quote.ask_size = random.randint(100, 1000)
            quote.last_price = price_base + random.uniform(-0.1, 0.1)
            quote.volume = random.randint(1000, 100000)
            quote.timestamp = int(time.time() * 1000)

            # 2. Serialize to Protobuf
            proto_bytes = quote.SerializeToString()
            msg_len = len(proto_bytes)

            # 3. Create 14-byte SpiderRock Header
            # Header format: \r\nP + 11-byte length string (space padded?)
            # The Rust code trims the string: let msg_len: usize = match len_str.trim().parse()
            # So "123        " works.
            
            header_signature = b"\r\nP"
            length_str = f"{msg_len:<11}" # Left align, pad with spaces to 11 chars
            header_len = length_str.encode('ascii')
            
            full_message = header_signature + header_len + proto_bytes
            
            # 4. Send
            await websocket.send(full_message)
            
            # Throttle slightly to simulate high traffic but not infinite loop crash
            await asyncio.sleep(0.01) # 10ms = 100 msg/sec

    except websockets.exceptions.ConnectionClosed:
        print("Client disconnected")

async def main():
    async with websockets.serve(handler, "localhost", 8765):
        print("SpiderRock Mock Server running on ws://localhost:8765")
        await asyncio.Future()  # run forever

if __name__ == "__main__":
    asyncio.run(main())
