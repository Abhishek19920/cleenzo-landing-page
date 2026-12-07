import AppStoreButtons from "./AppStoreButtons";

function DownloadApp() {
  return (
    <section
      id="download"
      aria-labelledby="download-heading"
      className="bg-gradient-to-br from-cleenzo-deep via-cleenzo to-cleenzo-light text-white"
    >
      <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 md:py-20">
        <h2 id="download-heading" className="text-3xl font-black leading-tight sm:text-4xl md:text-5xl">
          Book laundry with the Cleenzo app
        </h2>
        <p className="mx-auto mb-6 mt-4 max-w-lg text-sm leading-relaxed text-cleenzo-pale sm:text-base">
          Schedule a pickup, track your order, and pay after the store confirms your bill.
        </p>
        <AppStoreButtons className="justify-center" />
      </div>
    </section>
  );
}

export default DownloadApp;
