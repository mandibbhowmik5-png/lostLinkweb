import React, { useState } from "react";
import { Modal } from "../ui/UIPrimitives";
import { recoveryService } from "../../services/otherServices";
import { useWeb3 } from "../../context/Web3Context";
import { useToast } from "../../context/ToastContext";
import { getErrorMessage } from "../../utils/format";

export function RecoveryRequestModal({ open, onClose, item, onSubmitted }) {
  const { account } = useWeb3();
  const toast = useToast();
  const [form, setForm] = useState({
    message: "",
    proofDetails: "",
    foundLocation: "",
    finderWallet: account || "",
  });
  const [submitting, setSubmitting] = useState(false);

  const isClaim = item?.type === "found";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await recoveryService.createRequest({
        itemId: item._id,
        message: form.message,
        proofDetails: form.proofDetails,
        foundLocation: form.foundLocation,
        finderWallet: form.finderWallet || account || "",
      });
      toast.success(res.message);
      setForm({ message: "", proofDetails: "", foundLocation: "", finderWallet: account || "" });
      onSubmitted && onSubmitted(res.recoveryRequest);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isClaim ? "Submit Ownership Claim" : "Report Item Found / Request Recovery"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-200">
          Item: <strong>{item?.title}</strong> ({item?.itemCode}). Private information
          stays hidden until the owner verifies your request.
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Message to Owner *
          </label>
          <textarea
            required
            rows={3}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder={
              isClaim
                ? "Explain why this item belongs to you and how to arrange safe verification..."
                : "Describe where and when you found this item so the owner can coordinate pickup..."
            }
            className="input-field resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Verification Details / Proof
          </label>
          <textarea
            rows={2}
            value={form.proofDetails}
            onChange={(e) => setForm({ ...form, proofDetails: e.target.value })}
            placeholder="Unique marks, lockscreen note, partial serial number, or contents description..."
            className="input-field resize-none"
          />
        </div>

        {!isClaim && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Where Was It Found?
            </label>
            <input
              type="text"
              value={form.foundLocation}
              onChange={(e) => setForm({ ...form, foundLocation: e.target.value })}
              placeholder="e.g., Central Library 2nd Floor"
              className="input-field"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Your Wallet Address (Optional, recorded on recovery)
          </label>
          <input
            type="text"
            value={form.finderWallet}
            onChange={(e) => setForm({ ...form, finderWallet: e.target.value })}
            placeholder="0x..."
            className="input-field font-mono text-xs"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Submitting..." : "Send Recovery Request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
