import { createContext, useContext, useState } from "react";

export const UserContext = createContext(null);

export const UserProvider = UserContext.Provider;

export default function useUser(){
    return useContext(UserContext);
}