import { useMemo, useState } from "react";

type BookItem = {
  id: string;
  name: string;
  url: string;
  sizeKb: number;
};

const STORAGE_KEY = "ekitob-books";

function readBooksFromStorage(): BookItem[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as BookItem[];
    return parsed.filter((item) => item.name && item.url);
  } catch {
    return [];
  }
}

export default function App() {
  const [books, setBooks] = useState<BookItem[]>(() => readBooksFromStorage());
  const [error, setError] = useState<string>("");

  const canShare = useMemo(() => books.length > 0, [books.length]);

  const onAddPdf: React.ChangeEventHandler<HTMLInputElement> = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (file.type !== "application/pdf") {
      setError("Лутфан танҳо файли PDF интихоб кунед.");
      event.target.value = "";
      return;
    }

    setError("");

    const newBook: BookItem = {
      id: crypto.randomUUID(),
      name: file.name,
      url: URL.createObjectURL(file),
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    };

    setBooks((current) => {
      const updated = [newBook, ...current];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });

    event.target.value = "";
  };

  return (
    <main className="container">
      <section className="card">
        <h1>E-Kitob</h1>
        <p>
          Сабаби асосии кушода нашудани сайт одатан набудани файлҳои асосии барнома аст.
          Ҳоло версияи корӣ омода шуд, то саҳифа кушода шавад.
        </p>

        <h2>Иловаи китоб (PDF)</h2>
        <p>
          Шумо метавонед PDF-ро илова кунед ва ба дигарон линк фиристед. Барои истифодаи
          истеҳсолӣ (production), қадами оянда: нигоҳдорӣ дар S3/облако ва базаи маълумот.
        </p>

        <label className="upload">
          <span>PDF интихоб кунед</span>
          <input type="file" accept="application/pdf" onChange={onAddPdf} />
        </label>

        {error ? <p className="error">{error}</p> : null}

        <ul>
          {books.map((book) => (
            <li key={book.id}>
              <strong>{book.name}</strong>
              <span>{book.sizeKb} KB</span>
              <a href={book.url} target="_blank" rel="noreferrer">
                Кушодан
              </a>
            </li>
          ))}
        </ul>

        {!canShare ? (
          <p className="hint">Ҳоло китоб нест. PDF илова кунед, то рӯйхат намоён шавад.</p>
        ) : null}
      </section>
    </main>
  );
}
