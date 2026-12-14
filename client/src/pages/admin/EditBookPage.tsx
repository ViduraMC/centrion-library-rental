import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { deleteBook, getBook, updateBook } from '../../api';
import { BookForm } from '../../components/admin/BookForm';
import { CopiesSection } from '../../components/admin/CopiesSection';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusMessage } from '../../components/ui/StatusMessage';
import { useToast } from '../../context/ToastContext';
import { useRequest } from '../../hooks/useRequest';

export const EditBookPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  const load = useCallback(() => getBook(id), [id]);
  const { data: book, error, isLoading, reload } = useRequest(load);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!book) return <StatusMessage error={error} isLoading={isLoading} onRetry={reload} />;
  return (
    <>
      <PageHeader
        title={book.title}
        description={`by ${book.author}`}
        back={{ to: '/admin/books', label: 'All books' }}
        actions={
          <Link to={`/books/${book.id}`} className="button">
            View in catalogue
          </Link>
        }
      />
      <div className="split split-even">
        <BookForm
          book={book}
          submitLabel="Save changes"
          onSubmit={async (body) => {
            await updateBook(id, body);
            showToast('Your changes are saved');
            reload();
          }}
        />
        <div className="stack">
          <CopiesSection bookId={id} />
          <section className="card form">
            <h2>Delete this book</h2>
            <p className="muted">
              Past rentals keep the title and fee. A book that is out with a customer cannot be
              deleted.
            </p>
            <div className="button-row">
              <button
                type="button"
                className="button button-danger-quiet"
                onClick={() => setIsDeleting(true)}
              >
                Delete book
              </button>
            </div>
          </section>
        </div>
      </div>
      {isDeleting && (
        <ConfirmDialog
          title={`Delete ${book.title}?`}
          confirmLabel="Delete book"
          isDanger
          onConfirm={async () => {
            await deleteBook(id);
            showToast(`${book.title} was deleted`);
            await navigate('/admin/books', { replace: true });
          }}
          onClose={() => setIsDeleting(false)}
        >
          <p>
            The book, its cover and all its copies will be removed, also from customers’ carts. This
            cannot be undone.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
};
