import { useEffect, useMemo, useState } from "react";

type BookItem = {
  id: string;
  name: string;
  url: string;
  sizeKb: number;
  uploadedAt: string;
};

export default function App() {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [uploading, setUploading] = useState<boolean>(false);

  const canShare = useMemo(() => books.length > 0, [books.length]);

  useEffect(() => {
    void loadBooks();
  }, []);

  const loadBooks = async () => {
    setLoading(true);
    setError("");

    const response = await fetch("/api/books");
    if (!response.ok) {
      setError("Рӯйхати китобҳо бор нашуд.");
      setLoading(false);
      return;
    }

    const data = (await response.json()) as { books: BookItem[] };
    setBooks(data.books ?? []);
    setLoading(false);
  };

  const onAddPdf: React.ChangeEventHandler<HTMLInputElement> = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Лутфан танҳо файли PDF интихоб кунед.");
      event.target.value = "";
      return;
    }

    setError("");
    setUploading(true);

    const form = new FormData();
    form.append("book", file);

    const response = await fetch("/api/books", {
      method: "POST",
      body: form,
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      setError(payload.error ?? "Боркунии файл ноком шуд.");
      setUploading(false);
      event.target.value = "";
      return;
    }

    const payload = (await response.json()) as { book: BookItem };
    setBooks((current) => [payload.book, ...current]);
    setUploading(false);
    event.target.value = "";
  };

  return (
    <main className="container">
      <section className="card">
        <h1>E-Kitob</h1>
        <p>
          Акнун файлҳо дар сервер нигоҳ дошта мешаванд, бинобар ин баъд аз refresh ҳам мемонанд
          ва барои дигарон аз ҳамин сайт кушода мешаванд.
        </p>

        <h2>Иловаи китоб (PDF)</h2>
        <p>PDF интихоб кунед, баъд дар рӯйхат линк мегиред ва ба дигарон мефиристед.</p>

        <label className="upload">
          <span>{uploading ? "Бор шуда истодааст..." : "PDF интихоб кунед"}</span>
          <input type="file" accept="application/pdf" onChange={onAddPdf} disabled={uploading} />
        </label>

        {error ? <p className="error">{error}</p> : null}
        {loading ? <p className="hint">Рӯйхат бор шуда истодааст...</p> : null}

        <ul>
          {books.map((book) => (
            <li key={book.id}>
              <strong>{book.name}</strong>
              <span>{book.sizeKb} KB</span>
              <span className="muted">{new Date(book.uploadedAt).toLocaleString()}</span>
              <a href={book.url} target="_blank" rel="noreferrer">
                Кушодан
              </a>
            </li>
          ))}
        </ul>

        {!loading && !canShare ? (
          <p className="hint">Ҳоло китоб нест. PDF илова кунед, то барои дигарон дастрас шавад.</p>
        ) : null}
      </section>
    </main>
  );
}
