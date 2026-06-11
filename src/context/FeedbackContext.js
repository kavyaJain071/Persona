import { createContext, useContext, useState } from "react";

export const FeedbackContext = createContext({
    mdtext: "",
})

export const FeedbackProvider = FeedbackContext.Provider;

export default function useFeedback(){
    return useContext(FeedbackContext);
}