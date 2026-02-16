"use client";

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { Job, JobStatus } from "./types";

function jobsCol(uid: string) {
  return collection(db, "users", uid, "jobs");
}

export async function listJobs(uid: string): Promise<Job[]> {
  const q = query(jobsCol(uid), orderBy("dueDate", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Job, "id">) }));
}

export async function addJob(uid: string, job: Omit<Job, "id">) {
  await addDoc(jobsCol(uid), job);
}

export async function updateJobStatus(uid: string, jobId: string, status: JobStatus) {
  await updateDoc(doc(db, "users", uid, "jobs", jobId), { status });
}

export async function deleteJob(uid: string, jobId: string) {
  await deleteDoc(doc(db, "users", uid, "jobs", jobId));
}
