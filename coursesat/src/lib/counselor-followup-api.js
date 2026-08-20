"use client";

import { fetchCounselorJson } from "@/lib/counselor-api";

export function listFollowups(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return fetchCounselorJson(`/counselor/followups${qs ? `?${qs}` : ""}`);
}

export function getFollowup(id) {
  return fetchCounselorJson(`/counselor/followups/${id}`);
}

export function createFollowup(payload) {
  return fetchCounselorJson("/counselor/followups", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateFollowup(id, payload) {
  return fetchCounselorJson(`/counselor/followups/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function addFollowupNote(id, message) {
  return fetchCounselorJson(`/counselor/followups/${id}/notes`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export function linkFollowupStudent(id, payload) {
  return fetchCounselorJson(`/counselor/followups/${id}/link-student`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function extendFollowup(id, payload = {}) {
  return fetchCounselorJson(`/counselor/followups/${id}/extend`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function setFollowupCoursePeriod(id, payload) {
  return fetchCounselorJson(`/counselor/followups/${id}/course-period`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function sendFollowupChecklistMail(id, { field, value, attachments, mailAction, fullPay, attachItems }) {
  const formData = new FormData();
  formData.append("field", field);
  formData.append("value", value);
  if (mailAction) {
    formData.append("mail_action", mailAction);
  }
  if (fullPay) {
    formData.append("full_pay", "1");
  }
  (attachItems || []).forEach((item) => {
    formData.append("attach_items[]", item);
  });
  (attachments || []).forEach((file) => {
    formData.append("attachments[]", file);
  });

  return fetchCounselorJson(`/counselor/followups/${id}/send-checklist-mail`, {
    method: "POST",
    body: formData,
  });
}
