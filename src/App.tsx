import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const LearningPath = lazy(() => import('./pages/LearningPath'))
const Lessons = lazy(() => import('./pages/Lessons'))
const LessonPage = lazy(() => import('./pages/LessonPage'))
const Practice = lazy(() => import('./pages/Practice'))
const ExercisePage = lazy(() => import('./pages/ExercisePage'))
const Playground = lazy(() => import('./pages/Playground'))
const Explorer = lazy(() => import('./pages/Explorer'))
const MockExam = lazy(() => import('./pages/MockExam'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="path" element={<LearningPath />} />
          <Route path="lessons" element={<Lessons />} />
          <Route path="lessons/:lessonId" element={<LessonPage />} />
          <Route path="practice" element={<Practice />} />
          <Route path="practice/:exerciseId" element={<ExercisePage />} />
          <Route path="playground" element={<Playground />} />
          <Route path="explorer" element={<Explorer />} />
          <Route path="explorer/:table" element={<Explorer />} />
          <Route path="mock-exam" element={<MockExam />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
