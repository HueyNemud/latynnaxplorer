// Ce que la page montre à la place d'une vue : un message, ou l'attente.

import { Flex, Spinner, Text } from "@radix-ui/themes";
import type { ReactNode } from "react";

export function Message({ children }: { children: ReactNode }) {
  return (
    <Flex className="message" align="center" justify="center">
      <Text>{children}</Text>
    </Flex>
  );
}

export function Waiting() {
  return (
    <Message>
      <Spinner size="3" />
    </Message>
  );
}
