import TopBar from '@/components/TopBar';

export default function NotAvailable() {
  return (
    <>
      <TopBar />
      <main className="shell max-w-2xl py-6">
        <h1 className="title mb-4">Not available in your country yet</h1>
        <p className="text-lg">
          FridgeGenie uses a free AI service that can&apos;t be offered in the European Economic Area, the United Kingdom or
          Switzerland. Sorry about that.
        </p>
      </main>
    </>
  );
}
