import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../auth/AuthContext.jsx';
import { request } from '../api.js';
import { Badge, Button, Field } from './ui.jsx';

const QUESTION_LIMIT = 600;

const EXAMPLE_QUESTIONS = [
  'Подойдёт ли объект для семьи с ребёнком?',
  'Что видно на фотографиях?',
  'Сколько стоит квадратный метр?',
  'Какие особенности стоит учесть?',
];

function PropertyAssistant({ property = null }) {
  const { isAuthenticated } = useContext(AuthContext);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuestion('');
    setAnswer(null);
    setError('');
  }, [property?._id]);

  const chooseExample = (text) => {
    setQuestion(text);
    setAnswer(null);
    setError('');
  };

  const onPropertyQuestion = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3) {
      setError('Введите вопрос об объекте (минимум 3 символа)');
      return;
    }
    if (!property?._id) {
      setError('Объект ещё не загружен');
      return;
    }

    setLoading(true);
    setError('');
    setAnswer(null);
    try {
      const data = await request('/ai/property-question', {
        method: 'POST',
        body: { propertyId: property._id, question: trimmed },
      });
      setAnswer({ text: data.text, imagesUsed: Number(data.imagesUsed) || 0 });
    } catch (questionError) {
      setError(questionError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="assistant" aria-labelledby="assistant-title">
      <div className="assistant__intro">
        <span className="eyebrow">AI-консультант</span>
        <h2 id="assistant-title">Спросите об этом объекте</h2>
        <p>
          AI учитывает параметры и фотографии текущего объекта. Задайте вопрос о квартире, доме или коммерческом
          помещении — ответ будет основан на карточке, а не на общих рассуждениях.
        </p>
      </div>

      <form className="assistant__form" onSubmit={onPropertyQuestion}>
        <Field label="Ваш вопрос" hint={`До ${QUESTION_LIMIT} символов`} required>
          <textarea
            name="question"
            rows="4"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={QUESTION_LIMIT}
            placeholder="Например: насколько светлая квартира и удобна ли планировка для семьи?"
            disabled={!isAuthenticated || loading}
            required
          />
        </Field>
        <div className="assistant__examples" aria-label="Примеры вопросов">
          <span className="assistant__examples-label">Примеры вопросов</span>
          {EXAMPLE_QUESTIONS.map((example) => (
            <button
              key={example}
              type="button"
              className="assistant__example"
              onClick={() => chooseExample(example)}
              disabled={!isAuthenticated || loading}
            >
              {example}
            </button>
          ))}
        </div>
        <div className="assistant__actions">
          <Button type="submit" disabled={!isAuthenticated || loading}>
            {loading ? 'AI отвечает…' : 'Спросить AI'}
          </Button>
          <span className="assistant__counter">
            {question.length} / {QUESTION_LIMIT}
          </span>
        </div>

        {!isAuthenticated ? (
          <p className="assistant__login">
            AI-консультант доступен после входа. <Link className="text-link" to="/login">Войти в аккаунт →</Link>
          </p>
        ) : null}
        {error ? <div className="alert alert--danger">{error}</div> : null}
      </form>

      {answer ? (
        <div className="assistant__answer" aria-live="polite">
          <div className="assistant__answer-head">
            <span className="assistant__answer-label">Ответ AI</span>
            <Badge tone={answer.imagesUsed ? 'success' : 'neutral'}>
              {answer.imagesUsed ? `Учтено фото: ${answer.imagesUsed}` : 'Без фотографий'}
            </Badge>
          </div>
          <p className="assistant__text">{answer.text}</p>
        </div>
      ) : (
        <div className="assistant__empty">
          <strong>Ответ появится здесь</strong>
          <span>
            {loading
              ? 'AI изучает параметры и фотографии объекта…'
              : 'Выберите пример вопроса или напишите свой.'}
          </span>
        </div>
      )}
    </section>
  );
}

export default PropertyAssistant;
