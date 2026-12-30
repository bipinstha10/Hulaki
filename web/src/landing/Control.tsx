import { useState } from "react";
import { SERVICE_NAMES } from "../labels";

export function Control() {
  const [isResent, setIsResent] = useState(false);

  return (
    <section id="control" className="control">
      <div className="control-intro">
        <h2>Nothing leaves without your yes.</h2>
        <dl>
          <div>
            <dt>Drafts when you want them</dt>
            <dd>Save to Buffer as drafts, look them over, and publish when you’re ready.</dd>
          </div>
          <div>
            <dt>No accidental double posts</dt>
            <dd>
              Click twice and it still sends once. If a result is unclear, Hulaki asks you to check
              first.
            </dd>
          </div>
          <div>
            <dt>One problem stays one problem</dt>
            <dd>
              If one channel fails, the others still go out. Resend only the one that didn’t.
            </dd>
          </div>
        </dl>
      </div>
      <div className="delivery">
        <div className="delivery-title" lang="ne">
          कालो बिरालो
        </div>
        <div className="delivery-row">
          <span>{SERVICE_NAMES.youtube}</span>
          <span className="delivery-queued">In queue</span>
        </div>
        <div className="delivery-row">
          <span>{SERVICE_NAMES.tiktok}</span>
          <span
            className={isResent ? "delivery-queued" : "delivery-failed"}
            role={isResent ? "status" : undefined}
          >
            {isResent ? (
              "In queue"
            ) : (
              <>
                <span>Didn’t send</span>
                <button type="button" className="btn resend" onClick={() => setIsResent(true)}>
                  Send again
                </button>
              </>
            )}
          </span>
        </div>
        <div className="delivery-row">
          <span>{SERVICE_NAMES.instagram}</span>
          <span className="delivery-queued">In queue</span>
        </div>
      </div>
    </section>
  );
}
