import { ChefHat } from 'lucide-react';

export default function NotAvailable() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-green-50 to-blue-50">
      <div className="max-w-md bg-white text-gray-900 rounded-2xl shadow-lg p-8 text-center space-y-3">
        <ChefHat className="w-10 h-10 text-green-600 mx-auto" aria-hidden />
        <h1 className="text-xl font-semibold">Not available in your country yet</h1>
        <p>
          FridgeGenie uses a free AI service that can&apos;t be offered in the European Economic Area, the United Kingdom or
          Switzerland. Sorry about that.
        </p>
      </div>
    </main>
  );
}
