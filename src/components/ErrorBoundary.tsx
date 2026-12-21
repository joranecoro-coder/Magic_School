import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Home, RotateCcw, TriangleAlert } from 'lucide-react';

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Ловит ошибки отрисовки внутри экрана, чтобы приложение не «замирало»
 * пустым экраном: навигация и вкладки остаются доступными.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Экран не открылся', error, info.componentStack);
  }

  private reset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    if (!this.state.error) return this.props.children;

    return (
      <div className="error-screen" role="alert">
        <div className="state-card">
          <div className="state-card__icon state-card__icon--error">
            <TriangleAlert size={26} />
          </div>
          <h3>Экран не открылся</h3>
          <p>Что-то пошло не так при отрисовке. Попробуй ещё раз или вернись на главную — прогресс сохранён на сервере.</p>
          <div className="error-screen__actions">
            <button type="button" className="btn btn--primary btn--md btn--full" onClick={this.reset}>
              <RotateCcw size={17} />
              <span>Попробовать снова</span>
            </button>
            <a className="btn btn--secondary btn--md btn--full" href="/">
              <Home size={17} />
              <span>На главную</span>
            </a>
          </div>
        </div>
      </div>
    );
  }
}
