"use client";

import { useState } from "react";
import type { CollectorRecord } from "../interfaces/collector-record.interface";
import { adminRequest } from "../actions/admin-request";
import CollectorList from "./CollectorList";
import styles from "../admin.module.css";

export default function AdminView({ initialCollectors }: { initialCollectors: CollectorRecord[] }) {
  const [collectors, setCollectors] = useState(initialCollectors);
  const [error, setError] = useState("");
  async function refresh() {
    const result = await adminRequest<{ collectors: CollectorRecord[] }>("/api/admin/collectors");
    if (result.ok) {
      setCollectors(result.data.collectors);
      setError("");
    } else {
      setCollectors([]);
      setError(result.error);
    }
  }
  if (error) return <p className={styles.fieldError} role="alert">{error}</p>;
  return <CollectorList collectors={collectors} onChanged={refresh} />;
}
