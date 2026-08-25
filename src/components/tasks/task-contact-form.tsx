"use client";

import { useActionState, useTransition, useState } from "react";
import { Button } from "@/components/ui";
import { Trash2, Plus } from "lucide-react";
import type { TaskContact } from "@/lib/data/tasks";

interface ActionState {
  error: string | null;
}

const initialState: ActionState = { error: null };

interface TaskContactFormProps {
  contacts: TaskContact[];
  taskId: string;
  projectId: string;
  upsertAction: (
    taskId: string,
    projectId: string,
    prevState: ActionState,
    formData: FormData,
  ) => Promise<ActionState>;
  deleteAction: (
    contactId: string,
    taskId: string,
    projectId: string,
  ) => Promise<void>;
}

const MAX_CONTACTS = 3;

function ContactRow({
  contact,
  index,
  taskId,
  projectId,
  upsertAction,
  deleteAction,
}: {
  contact?: TaskContact;
  index: number;
  taskId: string;
  projectId: string;
  upsertAction: TaskContactFormProps["upsertAction"];
  deleteAction: TaskContactFormProps["deleteAction"];
}) {
  const boundAction = upsertAction.bind(null, taskId, projectId);
  const [state, formAction, pending] = useActionState(boundAction, initialState);
  const [isDeleting, startDelete] = useTransition();

  return (
    <div className="rounded-lg border border-gray-3/60 bg-surface/50 p-3">
      <form action={formAction} className="flex flex-wrap items-end gap-2">
        {contact?.id && <input type="hidden" name="contactId" value={contact.id} />}
        <input type="hidden" name="sortOrder" value={index} />

        <label className="flex flex-1 min-w-[140px] flex-col gap-1 text-xs text-gray-1">
          Tên đầu mối
          <input
            name="contactName"
            defaultValue={contact?.contactName ?? ""}
            placeholder="Vd: Anh Cường"
            className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
          />
        </label>
        <label className="flex flex-1 min-w-[140px] flex-col gap-1 text-xs text-gray-1">
          Đơn vị
          <input
            name="organization"
            defaultValue={contact?.organization ?? ""}
            placeholder="Vd: ITC / Viettel Networks"
            className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
          />
        </label>
        <label className="flex flex-1 min-w-[140px] flex-col gap-1 text-xs text-gray-1">
          Liên hệ
          <input
            name="contactInfo"
            defaultValue={contact?.contactInfo ?? ""}
            placeholder="SĐT / email"
            className="rounded-md border border-gray-3 px-2 py-1.5 text-sm outline-none focus:border-viettel-red"
          />
        </label>

        <div className="flex gap-1">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "..." : "Lưu"}
          </Button>
          {contact?.id && (
            <Button
              type="button"
              variant="ghost"
              disabled={isDeleting}
              className="!p-1.5 text-viettel-red-dark hover:bg-viettel-red/10"
              onClick={() => {
                if (window.confirm("Xoá đầu mối này?")) {
                  startDelete(() => {
                    void deleteAction(contact.id, taskId, projectId);
                  });
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </form>
      {state.error && <p className="mt-1 text-xs text-viettel-red-dark">{state.error}</p>}
    </div>
  );
}

export function TaskContactForm({
  contacts,
  taskId,
  projectId,
  upsertAction,
  deleteAction,
}: TaskContactFormProps) {
  const [showNew, setShowNew] = useState(false);
  const canAdd = contacts.length < MAX_CONTACTS;

  return (
    <div className="flex flex-col gap-3">
      {contacts.map((contact, i) => (
        <ContactRow
          key={contact.id}
          contact={contact}
          index={i}
          taskId={taskId}
          projectId={projectId}
          upsertAction={upsertAction}
          deleteAction={deleteAction}
        />
      ))}

      {showNew && (
        <ContactRow
          index={contacts.length}
          taskId={taskId}
          projectId={projectId}
          upsertAction={upsertAction}
          deleteAction={deleteAction}
        />
      )}

      {canAdd && !showNew && (
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="flex items-center gap-1 self-start text-xs text-viettel-red hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm đầu mối ({contacts.length}/{MAX_CONTACTS})
        </button>
      )}

      {contacts.length >= MAX_CONTACTS && (
        <p className="text-xs text-gray-2">Đã đủ {MAX_CONTACTS} đầu mối phối hợp.</p>
      )}
    </div>
  );
}
