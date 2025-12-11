/*eslint-disable block-scoped-var, id-length, no-control-regex, no-magic-numbers, no-prototype-builtins, no-redeclare, no-shadow, no-var, sort-vars*/
import * as $protobuf from "protobufjs/minimal";

// Common aliases
const $Reader = $protobuf.Reader, $Writer = $protobuf.Writer, $util = $protobuf.util;

// Exported root namespace
const $root = $protobuf.roots["default"] || ($protobuf.roots["default"] = {});

export const spiderrock = $root.spiderrock = (() => {

    /**
     * Namespace spiderrock.
     * @exports spiderrock
     * @namespace
     */
    const spiderrock = {};

    spiderrock.StockBookQuote = (function() {

        /**
         * Properties of a StockBookQuote.
         * @memberof spiderrock
         * @interface IStockBookQuote
         * @property {spiderrock.StockBookQuote.ITickerKey|null} [_tickerKey] StockBookQuote _tickerKey
         * @property {number|null} [bidPrice] StockBookQuote bidPrice
         * @property {number|null} [bidSize] StockBookQuote bidSize
         * @property {number|null} [askPrice] StockBookQuote askPrice
         * @property {number|null} [askSize] StockBookQuote askSize
         * @property {number|null} [lastPrice] StockBookQuote lastPrice
         * @property {number|null} [volume] StockBookQuote volume
         * @property {number|Long|null} [timestamp] StockBookQuote timestamp
         */

        /**
         * Constructs a new StockBookQuote.
         * @memberof spiderrock
         * @classdesc Represents a StockBookQuote.
         * @implements IStockBookQuote
         * @constructor
         * @param {spiderrock.IStockBookQuote=} [properties] Properties to set
         */
        function StockBookQuote(properties) {
            if (properties)
                for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                    if (properties[keys[i]] != null)
                        this[keys[i]] = properties[keys[i]];
        }

        /**
         * StockBookQuote _tickerKey.
         * @member {spiderrock.StockBookQuote.ITickerKey|null|undefined} _tickerKey
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype._tickerKey = null;

        /**
         * StockBookQuote bidPrice.
         * @member {number} bidPrice
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.bidPrice = 0;

        /**
         * StockBookQuote bidSize.
         * @member {number} bidSize
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.bidSize = 0;

        /**
         * StockBookQuote askPrice.
         * @member {number} askPrice
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.askPrice = 0;

        /**
         * StockBookQuote askSize.
         * @member {number} askSize
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.askSize = 0;

        /**
         * StockBookQuote lastPrice.
         * @member {number} lastPrice
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.lastPrice = 0;

        /**
         * StockBookQuote volume.
         * @member {number} volume
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.volume = 0;

        /**
         * StockBookQuote timestamp.
         * @member {number|Long} timestamp
         * @memberof spiderrock.StockBookQuote
         * @instance
         */
        StockBookQuote.prototype.timestamp = $util.Long ? $util.Long.fromBits(0,0,false) : 0;

        /**
         * Creates a new StockBookQuote instance using the specified properties.
         * @function create
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {spiderrock.IStockBookQuote=} [properties] Properties to set
         * @returns {spiderrock.StockBookQuote} StockBookQuote instance
         */
        StockBookQuote.create = function create(properties) {
            return new StockBookQuote(properties);
        };

        /**
         * Encodes the specified StockBookQuote message. Does not implicitly {@link spiderrock.StockBookQuote.verify|verify} messages.
         * @function encode
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {spiderrock.IStockBookQuote} message StockBookQuote message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        StockBookQuote.encode = function encode(message, writer) {
            if (!writer)
                writer = $Writer.create();
            if (message._tickerKey != null && Object.hasOwnProperty.call(message, "_tickerKey"))
                $root.spiderrock.StockBookQuote.TickerKey.encode(message._tickerKey, writer.uint32(/* id 1, wireType 2 =*/10).fork()).ldelim();
            if (message.bidPrice != null && Object.hasOwnProperty.call(message, "bidPrice"))
                writer.uint32(/* id 2, wireType 1 =*/17).double(message.bidPrice);
            if (message.bidSize != null && Object.hasOwnProperty.call(message, "bidSize"))
                writer.uint32(/* id 3, wireType 0 =*/24).int32(message.bidSize);
            if (message.askPrice != null && Object.hasOwnProperty.call(message, "askPrice"))
                writer.uint32(/* id 4, wireType 1 =*/33).double(message.askPrice);
            if (message.askSize != null && Object.hasOwnProperty.call(message, "askSize"))
                writer.uint32(/* id 5, wireType 0 =*/40).int32(message.askSize);
            if (message.lastPrice != null && Object.hasOwnProperty.call(message, "lastPrice"))
                writer.uint32(/* id 6, wireType 1 =*/49).double(message.lastPrice);
            if (message.volume != null && Object.hasOwnProperty.call(message, "volume"))
                writer.uint32(/* id 7, wireType 0 =*/56).int32(message.volume);
            if (message.timestamp != null && Object.hasOwnProperty.call(message, "timestamp"))
                writer.uint32(/* id 8, wireType 0 =*/64).int64(message.timestamp);
            return writer;
        };

        /**
         * Encodes the specified StockBookQuote message, length delimited. Does not implicitly {@link spiderrock.StockBookQuote.verify|verify} messages.
         * @function encodeDelimited
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {spiderrock.IStockBookQuote} message StockBookQuote message or plain object to encode
         * @param {$protobuf.Writer} [writer] Writer to encode to
         * @returns {$protobuf.Writer} Writer
         */
        StockBookQuote.encodeDelimited = function encodeDelimited(message, writer) {
            return this.encode(message, writer).ldelim();
        };

        /**
         * Decodes a StockBookQuote message from the specified reader or buffer.
         * @function decode
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @param {number} [length] Message length if known beforehand
         * @returns {spiderrock.StockBookQuote} StockBookQuote
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        StockBookQuote.decode = function decode(reader, length, error) {
            if (!(reader instanceof $Reader))
                reader = $Reader.create(reader);
            let end = length === undefined ? reader.len : reader.pos + length, message = new $root.spiderrock.StockBookQuote();
            while (reader.pos < end) {
                let tag = reader.uint32();
                if (tag === error)
                    break;
                switch (tag >>> 3) {
                case 1: {
                        message._tickerKey = $root.spiderrock.StockBookQuote.TickerKey.decode(reader, reader.uint32());
                        break;
                    }
                case 2: {
                        message.bidPrice = reader.double();
                        break;
                    }
                case 3: {
                        message.bidSize = reader.int32();
                        break;
                    }
                case 4: {
                        message.askPrice = reader.double();
                        break;
                    }
                case 5: {
                        message.askSize = reader.int32();
                        break;
                    }
                case 6: {
                        message.lastPrice = reader.double();
                        break;
                    }
                case 7: {
                        message.volume = reader.int32();
                        break;
                    }
                case 8: {
                        message.timestamp = reader.int64();
                        break;
                    }
                default:
                    reader.skipType(tag & 7);
                    break;
                }
            }
            return message;
        };

        /**
         * Decodes a StockBookQuote message from the specified reader or buffer, length delimited.
         * @function decodeDelimited
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
         * @returns {spiderrock.StockBookQuote} StockBookQuote
         * @throws {Error} If the payload is not a reader or valid buffer
         * @throws {$protobuf.util.ProtocolError} If required fields are missing
         */
        StockBookQuote.decodeDelimited = function decodeDelimited(reader) {
            if (!(reader instanceof $Reader))
                reader = new $Reader(reader);
            return this.decode(reader, reader.uint32());
        };

        /**
         * Verifies a StockBookQuote message.
         * @function verify
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {Object.<string,*>} message Plain object to verify
         * @returns {string|null} `null` if valid, otherwise the reason why it is not
         */
        StockBookQuote.verify = function verify(message) {
            if (typeof message !== "object" || message === null)
                return "object expected";
            if (message._tickerKey != null && message.hasOwnProperty("_tickerKey")) {
                let error = $root.spiderrock.StockBookQuote.TickerKey.verify(message._tickerKey);
                if (error)
                    return "_tickerKey." + error;
            }
            if (message.bidPrice != null && message.hasOwnProperty("bidPrice"))
                if (typeof message.bidPrice !== "number")
                    return "bidPrice: number expected";
            if (message.bidSize != null && message.hasOwnProperty("bidSize"))
                if (!$util.isInteger(message.bidSize))
                    return "bidSize: integer expected";
            if (message.askPrice != null && message.hasOwnProperty("askPrice"))
                if (typeof message.askPrice !== "number")
                    return "askPrice: number expected";
            if (message.askSize != null && message.hasOwnProperty("askSize"))
                if (!$util.isInteger(message.askSize))
                    return "askSize: integer expected";
            if (message.lastPrice != null && message.hasOwnProperty("lastPrice"))
                if (typeof message.lastPrice !== "number")
                    return "lastPrice: number expected";
            if (message.volume != null && message.hasOwnProperty("volume"))
                if (!$util.isInteger(message.volume))
                    return "volume: integer expected";
            if (message.timestamp != null && message.hasOwnProperty("timestamp"))
                if (!$util.isInteger(message.timestamp) && !(message.timestamp && $util.isInteger(message.timestamp.low) && $util.isInteger(message.timestamp.high)))
                    return "timestamp: integer|Long expected";
            return null;
        };

        /**
         * Creates a StockBookQuote message from a plain object. Also converts values to their respective internal types.
         * @function fromObject
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {Object.<string,*>} object Plain object
         * @returns {spiderrock.StockBookQuote} StockBookQuote
         */
        StockBookQuote.fromObject = function fromObject(object) {
            if (object instanceof $root.spiderrock.StockBookQuote)
                return object;
            let message = new $root.spiderrock.StockBookQuote();
            if (object._tickerKey != null) {
                if (typeof object._tickerKey !== "object")
                    throw TypeError(".spiderrock.StockBookQuote._tickerKey: object expected");
                message._tickerKey = $root.spiderrock.StockBookQuote.TickerKey.fromObject(object._tickerKey);
            }
            if (object.bidPrice != null)
                message.bidPrice = Number(object.bidPrice);
            if (object.bidSize != null)
                message.bidSize = object.bidSize | 0;
            if (object.askPrice != null)
                message.askPrice = Number(object.askPrice);
            if (object.askSize != null)
                message.askSize = object.askSize | 0;
            if (object.lastPrice != null)
                message.lastPrice = Number(object.lastPrice);
            if (object.volume != null)
                message.volume = object.volume | 0;
            if (object.timestamp != null)
                if ($util.Long)
                    (message.timestamp = $util.Long.fromValue(object.timestamp)).unsigned = false;
                else if (typeof object.timestamp === "string")
                    message.timestamp = parseInt(object.timestamp, 10);
                else if (typeof object.timestamp === "number")
                    message.timestamp = object.timestamp;
                else if (typeof object.timestamp === "object")
                    message.timestamp = new $util.LongBits(object.timestamp.low >>> 0, object.timestamp.high >>> 0).toNumber();
            return message;
        };

        /**
         * Creates a plain object from a StockBookQuote message. Also converts values to other types if specified.
         * @function toObject
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {spiderrock.StockBookQuote} message StockBookQuote
         * @param {$protobuf.IConversionOptions} [options] Conversion options
         * @returns {Object.<string,*>} Plain object
         */
        StockBookQuote.toObject = function toObject(message, options) {
            if (!options)
                options = {};
            let object = {};
            if (options.defaults) {
                object._tickerKey = null;
                object.bidPrice = 0;
                object.bidSize = 0;
                object.askPrice = 0;
                object.askSize = 0;
                object.lastPrice = 0;
                object.volume = 0;
                if ($util.Long) {
                    let long = new $util.Long(0, 0, false);
                    object.timestamp = options.longs === String ? long.toString() : options.longs === Number ? long.toNumber() : long;
                } else
                    object.timestamp = options.longs === String ? "0" : 0;
            }
            if (message._tickerKey != null && message.hasOwnProperty("_tickerKey"))
                object._tickerKey = $root.spiderrock.StockBookQuote.TickerKey.toObject(message._tickerKey, options);
            if (message.bidPrice != null && message.hasOwnProperty("bidPrice"))
                object.bidPrice = options.json && !isFinite(message.bidPrice) ? String(message.bidPrice) : message.bidPrice;
            if (message.bidSize != null && message.hasOwnProperty("bidSize"))
                object.bidSize = message.bidSize;
            if (message.askPrice != null && message.hasOwnProperty("askPrice"))
                object.askPrice = options.json && !isFinite(message.askPrice) ? String(message.askPrice) : message.askPrice;
            if (message.askSize != null && message.hasOwnProperty("askSize"))
                object.askSize = message.askSize;
            if (message.lastPrice != null && message.hasOwnProperty("lastPrice"))
                object.lastPrice = options.json && !isFinite(message.lastPrice) ? String(message.lastPrice) : message.lastPrice;
            if (message.volume != null && message.hasOwnProperty("volume"))
                object.volume = message.volume;
            if (message.timestamp != null && message.hasOwnProperty("timestamp"))
                if (typeof message.timestamp === "number")
                    object.timestamp = options.longs === String ? String(message.timestamp) : message.timestamp;
                else
                    object.timestamp = options.longs === String ? $util.Long.prototype.toString.call(message.timestamp) : options.longs === Number ? new $util.LongBits(message.timestamp.low >>> 0, message.timestamp.high >>> 0).toNumber() : message.timestamp;
            return object;
        };

        /**
         * Converts this StockBookQuote to JSON.
         * @function toJSON
         * @memberof spiderrock.StockBookQuote
         * @instance
         * @returns {Object.<string,*>} JSON object
         */
        StockBookQuote.prototype.toJSON = function toJSON() {
            return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
        };

        /**
         * Gets the default type url for StockBookQuote
         * @function getTypeUrl
         * @memberof spiderrock.StockBookQuote
         * @static
         * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
         * @returns {string} The default type url
         */
        StockBookQuote.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
            if (typeUrlPrefix === undefined) {
                typeUrlPrefix = "type.googleapis.com";
            }
            return typeUrlPrefix + "/spiderrock.StockBookQuote";
        };

        StockBookQuote.TickerKey = (function() {

            /**
             * Properties of a TickerKey.
             * @memberof spiderrock.StockBookQuote
             * @interface ITickerKey
             * @property {string|null} [ticker] TickerKey ticker
             * @property {string|null} [type] TickerKey type
             */

            /**
             * Constructs a new TickerKey.
             * @memberof spiderrock.StockBookQuote
             * @classdesc Represents a TickerKey.
             * @implements ITickerKey
             * @constructor
             * @param {spiderrock.StockBookQuote.ITickerKey=} [properties] Properties to set
             */
            function TickerKey(properties) {
                if (properties)
                    for (let keys = Object.keys(properties), i = 0; i < keys.length; ++i)
                        if (properties[keys[i]] != null)
                            this[keys[i]] = properties[keys[i]];
            }

            /**
             * TickerKey ticker.
             * @member {string} ticker
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @instance
             */
            TickerKey.prototype.ticker = "";

            /**
             * TickerKey type.
             * @member {string} type
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @instance
             */
            TickerKey.prototype.type = "";

            /**
             * Creates a new TickerKey instance using the specified properties.
             * @function create
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {spiderrock.StockBookQuote.ITickerKey=} [properties] Properties to set
             * @returns {spiderrock.StockBookQuote.TickerKey} TickerKey instance
             */
            TickerKey.create = function create(properties) {
                return new TickerKey(properties);
            };

            /**
             * Encodes the specified TickerKey message. Does not implicitly {@link spiderrock.StockBookQuote.TickerKey.verify|verify} messages.
             * @function encode
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {spiderrock.StockBookQuote.ITickerKey} message TickerKey message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            TickerKey.encode = function encode(message, writer) {
                if (!writer)
                    writer = $Writer.create();
                if (message.ticker != null && Object.hasOwnProperty.call(message, "ticker"))
                    writer.uint32(/* id 1, wireType 2 =*/10).string(message.ticker);
                if (message.type != null && Object.hasOwnProperty.call(message, "type"))
                    writer.uint32(/* id 2, wireType 2 =*/18).string(message.type);
                return writer;
            };

            /**
             * Encodes the specified TickerKey message, length delimited. Does not implicitly {@link spiderrock.StockBookQuote.TickerKey.verify|verify} messages.
             * @function encodeDelimited
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {spiderrock.StockBookQuote.ITickerKey} message TickerKey message or plain object to encode
             * @param {$protobuf.Writer} [writer] Writer to encode to
             * @returns {$protobuf.Writer} Writer
             */
            TickerKey.encodeDelimited = function encodeDelimited(message, writer) {
                return this.encode(message, writer).ldelim();
            };

            /**
             * Decodes a TickerKey message from the specified reader or buffer.
             * @function decode
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @param {number} [length] Message length if known beforehand
             * @returns {spiderrock.StockBookQuote.TickerKey} TickerKey
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            TickerKey.decode = function decode(reader, length, error) {
                if (!(reader instanceof $Reader))
                    reader = $Reader.create(reader);
                let end = length === undefined ? reader.len : reader.pos + length, message = new $root.spiderrock.StockBookQuote.TickerKey();
                while (reader.pos < end) {
                    let tag = reader.uint32();
                    if (tag === error)
                        break;
                    switch (tag >>> 3) {
                    case 1: {
                            message.ticker = reader.string();
                            break;
                        }
                    case 2: {
                            message.type = reader.string();
                            break;
                        }
                    default:
                        reader.skipType(tag & 7);
                        break;
                    }
                }
                return message;
            };

            /**
             * Decodes a TickerKey message from the specified reader or buffer, length delimited.
             * @function decodeDelimited
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {$protobuf.Reader|Uint8Array} reader Reader or buffer to decode from
             * @returns {spiderrock.StockBookQuote.TickerKey} TickerKey
             * @throws {Error} If the payload is not a reader or valid buffer
             * @throws {$protobuf.util.ProtocolError} If required fields are missing
             */
            TickerKey.decodeDelimited = function decodeDelimited(reader) {
                if (!(reader instanceof $Reader))
                    reader = new $Reader(reader);
                return this.decode(reader, reader.uint32());
            };

            /**
             * Verifies a TickerKey message.
             * @function verify
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {Object.<string,*>} message Plain object to verify
             * @returns {string|null} `null` if valid, otherwise the reason why it is not
             */
            TickerKey.verify = function verify(message) {
                if (typeof message !== "object" || message === null)
                    return "object expected";
                if (message.ticker != null && message.hasOwnProperty("ticker"))
                    if (!$util.isString(message.ticker))
                        return "ticker: string expected";
                if (message.type != null && message.hasOwnProperty("type"))
                    if (!$util.isString(message.type))
                        return "type: string expected";
                return null;
            };

            /**
             * Creates a TickerKey message from a plain object. Also converts values to their respective internal types.
             * @function fromObject
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {Object.<string,*>} object Plain object
             * @returns {spiderrock.StockBookQuote.TickerKey} TickerKey
             */
            TickerKey.fromObject = function fromObject(object) {
                if (object instanceof $root.spiderrock.StockBookQuote.TickerKey)
                    return object;
                let message = new $root.spiderrock.StockBookQuote.TickerKey();
                if (object.ticker != null)
                    message.ticker = String(object.ticker);
                if (object.type != null)
                    message.type = String(object.type);
                return message;
            };

            /**
             * Creates a plain object from a TickerKey message. Also converts values to other types if specified.
             * @function toObject
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {spiderrock.StockBookQuote.TickerKey} message TickerKey
             * @param {$protobuf.IConversionOptions} [options] Conversion options
             * @returns {Object.<string,*>} Plain object
             */
            TickerKey.toObject = function toObject(message, options) {
                if (!options)
                    options = {};
                let object = {};
                if (options.defaults) {
                    object.ticker = "";
                    object.type = "";
                }
                if (message.ticker != null && message.hasOwnProperty("ticker"))
                    object.ticker = message.ticker;
                if (message.type != null && message.hasOwnProperty("type"))
                    object.type = message.type;
                return object;
            };

            /**
             * Converts this TickerKey to JSON.
             * @function toJSON
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @instance
             * @returns {Object.<string,*>} JSON object
             */
            TickerKey.prototype.toJSON = function toJSON() {
                return this.constructor.toObject(this, $protobuf.util.toJSONOptions);
            };

            /**
             * Gets the default type url for TickerKey
             * @function getTypeUrl
             * @memberof spiderrock.StockBookQuote.TickerKey
             * @static
             * @param {string} [typeUrlPrefix] your custom typeUrlPrefix(default "type.googleapis.com")
             * @returns {string} The default type url
             */
            TickerKey.getTypeUrl = function getTypeUrl(typeUrlPrefix) {
                if (typeUrlPrefix === undefined) {
                    typeUrlPrefix = "type.googleapis.com";
                }
                return typeUrlPrefix + "/spiderrock.StockBookQuote.TickerKey";
            };

            return TickerKey;
        })();

        return StockBookQuote;
    })();

    return spiderrock;
})();

export { $root as default };
