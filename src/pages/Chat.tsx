import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatInterface } from "@/components/chat/ChatInterface";

export default function Chat() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-4 pb-8">
        <div className="container mx-auto px-4">
          <ChatInterface />
        </div>
      </main>

      <Footer />
    </div>
  );
}