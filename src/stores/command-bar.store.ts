import { createStore } from "solid-js";

interface CommandBarState {
  isVisible: boolean;
}

const initialState: CommandBarState = { isVisible: false };

const [state, setState] = createStore(initialState);

export const commandBarState = state;
const setIsVisible = (isVisible: boolean) =>
  setState(s => {
    s.isVisible = isVisible;
  });

export const hideCommandBar = () => setIsVisible(false);

export const showCommandBar = () => setIsVisible(true);
