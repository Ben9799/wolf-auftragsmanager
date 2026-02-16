export type JobStatus = "offen" | "in_arbeit" | "fertig" | "abgegeben";

export type Job = {
  id: string;
  customerName: string;
  customerContact: string;
  dueDate: string; // YYYY-MM-DD
  jobDescription: string;
  priceTotal: number;
  pricePaid: number;
  status: JobStatus;
  notes: string;
  createdAt: string; // ISO
};
