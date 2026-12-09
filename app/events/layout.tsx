import { BuyerAreaShell } from "@/shared/components/buyer/BuyerShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <BuyerAreaShell>{children}</BuyerAreaShell>;
}
