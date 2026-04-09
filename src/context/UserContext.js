import { createContext, useContext, useState } from "react";

export const UserContext = createContext({
    userId: -1,
    userName: "",
    admin: false,
})

export const UserProvider = UserContext.Provider;

export default function useUser(){
    return useContext(UserContext);
}