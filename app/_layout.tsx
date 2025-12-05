import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
export type RootStackParamList = {
  Login: undefined;
  Chat: { name: string };
};
export default function RootLayout() {
  return (
    <>
      <Slot />
      <StatusBar style="auto" />
    </>
  );
}
