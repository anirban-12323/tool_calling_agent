import readline_sync from "readline-sync";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
function sum(num1, num2) {
  return num1 + num2;
}

function isPrime(num) {
  if (num <= 1) {
    return false;
  }

  for (let i = 2; i <= Math.sqrt(num); i++) {
    if (num % i === 0) {
      return false;
    }
  }

  return true;
}

async function currencyConverter(amount) {
  let response = await fetch(
    `https://api.frankfurter.dev/v1/latest?from=USD&to=INR&amount=${amount}`,
  );
  let data = await response.json();

  return data;
}

//function declarations

const tools = [
  {
    functionDeclarations: [
      {
        name: "sum",
        description: "Add teo numbers",

        parametersJsonSchema: {
          type: "object",
          properties: {
            num1: { type: "number" },
            num2: { type: "number" },
          },
          required: ["num1", "num2"],
        },
      },
      {
        name: "isPrime",
        description: "Check whether a number is prime",

        parametersJsonSchema: {
          type: "object",
          properties: {
            num: { type: "number" },
          },
          required: ["num"],
        },
      },
      {
        name: "currencyConverter",
        description: "Convert an amount from USD to INR",

        parametersJsonSchema: {
          type: "object",
          properties: {
            amount: { type: "number" },
          },
          required: ["amount"],
        },
      },
    ],
  },
];

const userQuestion = readline_sync.question("Ask your question : ->");

const History = [];

async function executeFunction(functionCall) {
  const { name, args } = functionCall;

  if (name === "sum") {
    return sum(args.num1, args.num2);
  } else if (name == "isPrime") {
    return isPrime(args.num);
  } else if (name == "currencyConverter") {
    return await currencyConverter(args.amount);
  } else {
    throw new Error("Unknown function: " + name);
  }
}

const runaiAgent = async (userQuestion) => {
  //store the question in history
  History.push({
    role: "user",
    parts: [
      {
        text: userQuestion,
      },
    ],
  });
  while (true) {
    //send the question to the gemini
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: History,

      config: {
        tools: tools,
      },
    });

    const functionCalls = response.functionCalls;

    if (!functionCalls || functionCalls.length === 0) {
      console.log("AI :", response.text);

      return;
    }

    History.push(response.candidates[0].content);

    const functionResponses = [];

    for (const functionCall of functionCalls) {
      const result = await executeFunction(functionCall);

      functionResponses.push({
        functionResponse: {
          name: functionCall.name,
          response: {
            result: result,
          },
        },
      });
    }

    // send function results back to gemini

    History.push({
      role: "user",
      parts: functionResponses,
    });
  }
  //get geminis final response

  const finalResponse = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: History,
    config: {
      tools: tools,
    },
  });

  console.log("AI :", finalResponse.text);

  //store final response

  History.push(finalResponse.candidates[0].content);
};

//start the agent

await runaiAgent(userQuestion);
