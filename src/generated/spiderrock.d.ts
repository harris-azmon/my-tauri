import * as $protobuf from "protobufjs";
import Long = require("long");
/** Namespace spiderrock. */
export namespace spiderrock {

    /** Properties of a StockBookQuote. */
    interface IStockBookQuote {

        /** StockBookQuote _tickerKey */
        _tickerKey?: (spiderrock.StockBookQuote.ITickerKey|null);

        /** StockBookQuote bidPrice */
        bidPrice?: (number|null);

        /** StockBookQuote bidSize */
        bidSize?: (number|null);

        /** StockBookQuote askPrice */
        askPrice?: (number|null);

        /** StockBookQuote askSize */
        askSize?: (number|null);

        /** StockBookQuote lastPrice */
        lastPrice?: (number|null);

        /** StockBookQuote volume */
        volume?: (number|null);

        /** StockBookQuote timestamp */
        timestamp?: (number|Long|null);
    }

    /** Represents a StockBookQuote. */
    class StockBookQuote implements IStockBookQuote {

        /**
         * Constructs a new StockBookQuote.
         * @param [properties] Properties to set
         */
        constructor(properties?: spiderrock.IStockBookQuote);

        /** StockBookQuote _tickerKey. */
        public _tickerKey?: (spiderrock.StockBookQuote.ITickerKey|null);

        /** StockBookQuote bidPrice. */
        public bidPrice: number;

        /** StockBookQuote bidSize. */
        public bidSize: number;

        /** StockBookQuote askPrice. */
        public askPrice: number;

        /** StockBookQuote askSize. */
        public askSize: number;

        /** StockBookQuote lastPrice. */
        public lastPrice: number;

        /** StockBookQuote volume. */
        public volume: number;

        /** StockBookQuote timestamp. */
        public timestamp: (number|Long);

        /**
         * Creates a new StockBookQuote instance using the specified properties.
         * @param [properties] Properties to set
         * @returns StockBookQuote instance
         */
        public static create(properties?: spiderrock.IStockBookQuote): spiderrock.StockBookQuote;

        /**
         * Encodes the specified StockBookQuote message. Does not implicitly {@link spiderrock.StockBookQuote.verify|verify} messages.
         * @param message StockBookQuote message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encode(message: spiderrock.IStockBookQuote, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Encodes the specified StockBookQuote message, length delimited. Does not implicitly {@link spiderrock.StockBookQuote.verify|verify} messages.
         * @param message StockBookQuote message or plain object to encode
         * @param [writer] Writer to encode to
         * @returns Writer
         */
        public static encodeDelimited(message: spiderrock.IStockBookQuote, writer?: $protobuf.Writer): $protobuf.Writer;

        /**
         * Decodes a StockBookQuote message from the specified reader or buffer.
         * @param reader Reader or buffer to decode from
         * @param [length] Message length if known beforehand
         * @returns StockBookQuote
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): spiderrock.StockBookQuote;

        /**
         * Decodes a StockBookQuote message from the specified reader or buffer, length delimited.
         * @param reader Reader or buffer to decode from
         * @returns StockBookQuote
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): spiderrock.StockBookQuote;

        /**
         * Verifies a StockBookQuote message.
         * @param message Plain object to verify
         * @returns `null` if valid, otherwise the reason why it is not
         */
        public static verify(message: { [k: string]: any }): (string|null);

        /**
         * Creates a StockBookQuote message from a plain object. Also converts values to their respective internal types.
         * @param object Plain object
         * @returns StockBookQuote
         */
        public static fromObject(object: { [k: string]: any }): spiderrock.StockBookQuote;

        /**
         * Creates a plain object from a StockBookQuote message. Also converts values to other types if specified.
         * @param message StockBookQuote
         * @param [options] Conversion options
         * @returns Plain object
         */
        public static toObject(message: spiderrock.StockBookQuote, options?: $protobuf.IConversionOptions): { [k: string]: any };

        /**
         * Converts this StockBookQuote to JSON.
         * @returns JSON object
         */
        public toJSON(): { [k: string]: any };

        /**
         * Gets the default type url for StockBookQuote
         * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns The default type url
         */
        public static getTypeUrl(typeUrlPrefix?: string): string;
    }

    namespace StockBookQuote {

        /** Properties of a TickerKey. */
        interface ITickerKey {

            /** TickerKey ticker */
            ticker?: (string|null);

            /** TickerKey type */
            type?: (string|null);
        }

        /** Represents a TickerKey. */
        class TickerKey implements ITickerKey {

            /**
             * Constructs a new TickerKey.
             * @param [properties] Properties to set
             */
            constructor(properties?: spiderrock.StockBookQuote.ITickerKey);

            /** TickerKey ticker. */
            public ticker: string;

            /** TickerKey type. */
            public type: string;

            /**
             * Creates a new TickerKey instance using the specified properties.
             * @param [properties] Properties to set
             * @returns TickerKey instance
             */
            public static create(properties?: spiderrock.StockBookQuote.ITickerKey): spiderrock.StockBookQuote.TickerKey;

            /**
             * Encodes the specified TickerKey message. Does not implicitly {@link spiderrock.StockBookQuote.TickerKey.verify|verify} messages.
             * @param message TickerKey message or plain object to encode
             * @param [writer] Writer to encode to
             * @returns Writer
             */
            public static encode(message: spiderrock.StockBookQuote.ITickerKey, writer?: $protobuf.Writer): $protobuf.Writer;

            /**
             * Encodes the specified TickerKey message, length delimited. Does not implicitly {@link spiderrock.StockBookQuote.TickerKey.verify|verify} messages.
             * @param message TickerKey message or plain object to encode
             * @param [writer] Writer to encode to
             * @returns Writer
             */
            public static encodeDelimited(message: spiderrock.StockBookQuote.ITickerKey, writer?: $protobuf.Writer): $protobuf.Writer;

            /**
             * Decodes a TickerKey message from the specified reader or buffer.
             * @param reader Reader or buffer to decode from
             * @param [length] Message length if known beforehand
             * @returns TickerKey
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            public static decode(reader: ($protobuf.Reader|Uint8Array), length?: number): spiderrock.StockBookQuote.TickerKey;

            /**
             * Decodes a TickerKey message from the specified reader or buffer, length delimited.
             * @param reader Reader or buffer to decode from
             * @returns TickerKey
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            public static decodeDelimited(reader: ($protobuf.Reader|Uint8Array)): spiderrock.StockBookQuote.TickerKey;

            /**
             * Verifies a TickerKey message.
             * @param message Plain object to verify
             * @returns `null` if valid, otherwise the reason why it is not
             */
            public static verify(message: { [k: string]: any }): (string|null);

            /**
             * Creates a TickerKey message from a plain object. Also converts values to their respective internal types.
             * @param object Plain object
             * @returns TickerKey
             */
            public static fromObject(object: { [k: string]: any }): spiderrock.StockBookQuote.TickerKey;

            /**
             * Creates a plain object from a TickerKey message. Also converts values to other types if specified.
             * @param message TickerKey
             * @param [options] Conversion options
             * @returns Plain object
             */
            public static toObject(message: spiderrock.StockBookQuote.TickerKey, options?: $protobuf.IConversionOptions): { [k: string]: any };

            /**
             * Converts this TickerKey to JSON.
             * @returns JSON object
             */
            public toJSON(): { [k: string]: any };

            /**
             * Gets the default type url for TickerKey
             * @param [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns The default type url
             */
            public static getTypeUrl(typeUrlPrefix?: string): string;
        }
    }
}
