const { Kafka } = require("kafkajs");

const kafka = new Kafka({
  clientId: "auctionhub",
  brokers: [process.env.KAFKA_BROKER || "localhost:9092"]
});

const producer = kafka.producer();
let producerConnected = false;

const connectKafka = async () => {
  if (producerConnected) {
    return;
  }

  try {
    await producer.connect();
    producerConnected = true;
    console.log("Kafka producer connected");
  } catch (error) {
    console.log("Kafka connection error:", error.message);
  }
};

const sendBidEvent = async (event) => {
  await producer.send({
    topic: "bid-events",
    messages: [{ value: JSON.stringify(event) }]
  });
};

module.exports = { kafka, producer, connectKafka, sendBidEvent };
