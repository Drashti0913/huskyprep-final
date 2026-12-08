import PropTypes from "prop-types";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteSession, listSessions } from "../../api/sessionsApi.js";
import { metaShape, userShape } from "../../utils/propShapes.js";
import ConfirmDialog from "../common/ConfirmDialog.jsx";
import Pagination from "../common/Pagination.jsx";
import SessionCard from "./SessionCard.jsx";
import SessionFilters from "./SessionFilters.jsx";
import SessionForm from "./SessionForm.jsx";
import TopicSummary from "./TopicSummary.jsx";
import "./PracticePage.css";

const PAGE_SIZE = 10;

export default function PracticePage({ user, meta, onNotify }) {
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const resultsHeading = useRef(null);
  const formRegion = useRef(null);

  // Keeps keyboard and screen reader users oriented after the list changes.
  const focusResults = () => resultsHeading.current?.focus();
  const justDeleted = useRef(false);

  // The deleted card's button is gone, so send focus to the list heading.
  const handleDialogClosed = useCallback(() => {
    if (justDeleted.current) {
      justDeleted.current = false;
      resultsHeading.current?.focus();
    }
  }, []);

  // Refetch whenever the filters, the page or a save/delete changes the list.
  useEffect(() => {
    let ignore = false;
    listSessions({ ...filters, page, limit: PAGE_SIZE })
      .then((result) => {
        if (!ignore) setData(result);
      })
      .catch((err) => onNotify(err.message, "error"));
    return () => {
      ignore = true;
    };
  }, [filters, page, reloadKey, onNotify]);

  const reload = () => setReloadKey((key) => key + 1);

  function changePage(next) {
    setPage(next);
    focusResults();
  }

  function startEdit(session) {
    setEditing(session);
    formRegion.current?.scrollIntoView({ block: "start" });
  }

  function cancelEdit() {
    setEditing(null);
    focusResults();
  }

  function handleSaved(saved, wasEdit) {
    setEditing(null);
    onNotify(
      wasEdit
        ? "Session updated."
        : `Logged ${saved.minutes} minutes of ${saved.topic}.`,
    );
    if (!wasEdit && page !== 1) setPage(1);
    else reload();
  }

  async function confirmDelete() {
    try {
      await deleteSession(toDelete._id);
      onNotify("Session deleted.");
      setToDelete(null);
      if (data?.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
      justDeleted.current = true;
    } catch (err) {
      onNotify(err.message, "error");
    }
  }

  return (
    <div className="practice-page">
      <header className="page-heading">
        <h1 id="page-title" tabIndex={-1}>
          {user.username}&apos;s practice log
        </h1>
        <p>
          Only you can see these sessions. Use the summary to spot the topics
          you have practiced least or feel least confident about.
        </p>
        <a className="page-jump" href="#session-form-title">
          Log a practice session
        </a>
      </header>
      <div className="page-layout">
        <div className="practice-main">
          <TopicSummary summary={data?.summary ?? []} topics={meta.topics} />
          <section aria-labelledby="session-results-title">
            <h2
              id="session-results-title"
              className="section-title"
              ref={resultsHeading}
              tabIndex={-1}
            >
              Your sessions
            </h2>
            <SessionFilters
              meta={meta}
              onApply={(next) => {
                setFilters(next);
                setPage(1);
              }}
            />
            <p className="summary-text" aria-live="polite">
              {!data
                ? "Loading sessions…"
                : `${data.total.toLocaleString()} session${data.total === 1 ? "" : "s"} found.`}
            </p>
            {data && data.items.length === 0 ? (
              <p className="empty-state">
                No sessions yet. Log your first one with the form.
              </p>
            ) : (
              <ul className="card-list">
                {data?.items.map((session) => (
                  <li key={session._id}>
                    <SessionCard
                      session={session}
                      onEdit={() => startEdit(session)}
                      onDelete={() => setToDelete(session)}
                    />
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              page={page}
              limit={PAGE_SIZE}
              total={data?.total ?? 0}
              label="Session pages"
              onPageChange={changePage}
            />
          </section>
        </div>
        <aside ref={formRegion} aria-label="Log a practice session">
          <SessionForm
            key={editing?._id || "new"}
            meta={meta}
            editing={editing}
            onSaved={handleSaved}
            onCancel={cancelEdit}
          />
        </aside>
      </div>
      <ConfirmDialog
        message={
          toDelete ? `Delete your "${toDelete.question}" session?` : null
        }
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
        onClosed={handleDialogClosed}
      />
    </div>
  );
}

PracticePage.propTypes = {
  user: userShape.isRequired,
  meta: metaShape.isRequired,
  onNotify: PropTypes.func.isRequired,
};
