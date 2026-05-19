import { createContext, useContext } from "react";

export const QuestionsContext = createContext({
    questionList: [],
    totalQuestions: -1,
    currentQuestion: -1,
})

export const QuestionsProvider = QuestionsContext.Provider;

export default function useQuestions(){
    return useContext(QuestionsContext);
}