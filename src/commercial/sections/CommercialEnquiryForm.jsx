import { useState } from "react";
import { BUSINESS_TYPES, MONTHLY_VOLUMES } from "../data";
import { submitCommercialLead } from "../submitLead";

const emptyForm = {
  business_name: "",
  contact_person: "",
  mobile: "",
  email: "",
  business_type: "",
  monthly_volume: "",
  pickup_address: "",
  requirement_details: "",
};

function CommercialEnquiryForm() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
    setWhatsappUrl("");
    setSuccess(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.business_name.trim() ||
      !form.mobile.trim() ||
      !form.business_type ||
      !form.monthly_volume
    ) {
      setError("Please fill all required fields.");
      return;
    }

    const digits = form.mobile.replace(/\D/g, "").slice(-10);
    if (digits.length !== 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    setLoading(true);
    setWhatsappUrl("");
    setSuccess(false);
    try {
      const result = await submitCommercialLead({ ...form, mobile: digits });
      if (result.ok) {
        setForm(emptyForm);
        setSuccess(true);
      } else {
        setWhatsappUrl(result.whatsappUrl);
      }
    } catch {
      setError("Something went wrong. Please try again or call us directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="commercial-enquiry" className="scroll-mt-36 bg-slate-50 py-16 md:py-20">
      <div className="max-w-2xl mx-auto px-4 md:px-8">
        <h2 className="text-3xl md:text-4xl font-black text-[#0A3D91] text-center mb-2">
          Commercial Enquiry
        </h2>
        <p className="text-slate-600 text-center mb-8">
          Tell us about your business — our commercial team will tailor a program for you.
        </p>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-5">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700 mb-1 block">Business Name *</span>
              <input
                required
                autoComplete="organization"
                value={form.business_name}
                onChange={(e) => update("business_name", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700 mb-1 block">Mobile Number *</span>
              <input
                required
                type="tel"
                autoComplete="tel"
                value={form.mobile}
                onChange={(e) => update("mobile", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700 mb-1 block">Business Type *</span>
              <select
                required
                value={form.business_type}
                onChange={(e) => update("business_type", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40 bg-white"
              >
                <option value="">Select type</option>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700 mb-1 block">Approximate monthly volume *</span>
              <select
                required
                value={form.monthly_volume}
                onChange={(e) => update("monthly_volume", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40 bg-white"
              >
                <option value="">Select volume</option>
                <option value="Not sure">Not sure yet</option>
                {MONTHLY_VOLUMES.map((vol) => (
                  <option key={vol} value={vol}>{vol}</option>
                ))}
              </select>
            </label>
          </div>

          <details className="rounded-xl border border-slate-200 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              Add contact and pickup details (optional)
            </summary>
            <div className="mt-4 space-y-4">
            <label className="block">
              <span className="text-sm font-semibold text-slate-700 mb-1 block">Contact person</span>
              <input
                autoComplete="name"
                value={form.contact_person}
                onChange={(e) => update("contact_person", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-slate-700 mb-1 block">Email Address</span>
              <input
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40"
              />
            </label>
              <label className="block">
                <span className="text-sm font-semibold text-slate-700 mb-1 block">Pickup address</span>
                <textarea
                  rows={3}
                  value={form.pickup_address}
                  onChange={(e) => update("pickup_address", e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40 resize-y"
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-slate-700 mb-1 block">Requirement Details</span>
                <textarea
                  rows={3}
                  value={form.requirement_details}
                  onChange={(e) => update("requirement_details", e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#0A3D91]/40 resize-y"
                />
              </label>

            </div>
          </details>

          {error && (
            <p role="alert" className="text-red-600 text-sm font-semibold bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          {whatsappUrl ? (
            <div className="space-y-2" role="status">
              <p className="text-sm text-slate-600">Your request is ready. Open WhatsApp and send the message to Cleenzo.</p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="block w-full rounded-xl bg-[#0A3D91] py-4 text-center font-bold text-white hover:bg-[#072d6b]"
              >
                Continue on WhatsApp
              </a>
            </div>
          ) : (
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0A3D91] text-white font-bold py-4 rounded-xl hover:bg-[#072d6b] transition disabled:opacity-60"
            >
              {loading ? "Submitting…" : "Request commercial quote"}
            </button>
          )}
          {success && (
            <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
              Request received. The commercial team will call the number you provided.
            </p>
          )}
        </form>
      </div>
    </section>
  );
}

export default CommercialEnquiryForm;
