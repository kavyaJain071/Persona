from typing import Any, TypedDict

from langchain_google_genai import ChatGoogleGenerativeAI
from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel


class GenerationState(TypedDict):
    prompt: str
    output_schema: type[BaseModel]
    validated_output: BaseModel | None


def create_generation_graph(api_key: str):
    model = ChatGoogleGenerativeAI(
        model="gemini-2.5-flash-lite",
        google_api_key=api_key,
        temperature=1.0,
    )

    def generate_structured_response(
        state: GenerationState,
    ) -> dict[str, BaseModel]:
        structured_model = model.with_structured_output(
            state["output_schema"],
            method="json_schema",
        )
        response = structured_model.invoke(state["prompt"])
        if not isinstance(response, BaseModel):
            raise TypeError("The LLM did not return a validated Pydantic model")
        return {"validated_output": response}

    workflow = StateGraph(GenerationState)
    workflow.add_node("generate_structured_response", generate_structured_response)
    workflow.add_edge(START, "generate_structured_response")
    workflow.add_edge("generate_structured_response", END)

    return workflow.compile()


def generate_output(
    graph: Any,
    prompt: str,
    output_schema: type[BaseModel],
) -> dict[str, Any]:
    result = graph.invoke({
        "prompt": prompt,
        "output_schema": output_schema,
        "validated_output": None,
    })
    validated_output = result["validated_output"]
    if not isinstance(validated_output, output_schema):
        raise TypeError(f"Expected validated output of type {output_schema.__name__}")
    return validated_output.model_dump()
