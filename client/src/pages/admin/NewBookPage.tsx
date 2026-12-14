import { useNavigate } from 'react-router';
import { createBook } from '../../api';
import { BookForm } from '../../components/admin/BookForm';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../context/ToastContext';

export const NewBookPage = () => {
  const navigate = useNavigate();
  const showToast = useToast();
  return (
    <div className="narrow">
      <PageHeader title="Add a book" back={{ to: '/admin/books', label: 'All books' }} />
      <BookForm
        submitLabel="Add book"
        onSubmit={async (body) => {
          const book = await createBook(body);
          showToast(`${book.title} is now in the catalogue`);
          await navigate(`/admin/books/${book.id}`, { replace: true });
        }}
      />
    </div>
  );
};
