"use client";

import { useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/lib/convex-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface FeedbackButtonsProps {
  answerId: string;
}

export function FeedbackButtons({ answerId }: FeedbackButtonsProps) {
  const sendFeedback = useMutation(api.feedback.submitFeedback);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleVote(value: "up" | "down") {
    await sendFeedback({
      answerId,
      value,
      note: note.trim().length > 0 ? note.trim() : undefined
    });
    setSubmitted(true);
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button type="button" variant="secondary" size="sm" disabled={submitted} onClick={() => handleVote("up")}>
          <ThumbsUp className="h-4 w-4" />
          Faydalı
        </Button>
        <Button type="button" variant="secondary" size="sm" disabled={submitted} onClick={() => handleVote("down")}>
          <ThumbsDown className="h-4 w-4" />
          Eksik
        </Button>
      </div>
      <Input
        placeholder="İstersen kısa geri bildirim ekle"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        disabled={submitted}
      />
      {submitted ? <p className="text-xs text-foreground/70">Geri bildiriminiz alındı.</p> : null}
    </div>
  );
}

