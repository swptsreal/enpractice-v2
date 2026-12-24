import axiosClient from './axiosClient';

export const vocabCurriculumApi = {
    getTracks() {
        return axiosClient.get('/vocab/tracks');
    },

    activateTrack(trackId) {
        return axiosClient.put(`/vocab/tracks/${trackId}/activate`);
    },

    getPath(trackId = null, params = {}) {
        return trackId
            ? axiosClient.get(`/vocab/tracks/${trackId}/path`, { params })
            : axiosClient.get('/vocab/path', { params });
    },

    startLesson(lessonId) {
        return axiosClient.post(`/vocab/lessons/${lessonId}/start`);
    },

    completeLesson(lessonId, payload) {
        return axiosClient.post(`/vocab/lessons/${lessonId}/complete`, payload);
    },

    listTopics(params = {}) {
        return axiosClient.get('/vocab/topics', { params });
    },

    getTopicDetail(slug) {
        return axiosClient.get(`/vocab/topics/${encodeURIComponent(slug)}`);
    },

    createQuickPractice(slug, payload = {}) {
        return axiosClient.post(`/vocab/topics/${encodeURIComponent(slug)}/quick-practice`, payload);
    },

    saveTopicWord(slug, wordId) {
        return axiosClient.post(`/vocab/topics/${encodeURIComponent(slug)}/save-word/${wordId}`);
    },

    getWritingSpeakingHints(params = {}) {
        return axiosClient.get('/vocab/writing-speaking-hints', { params });
    },

    getLatestPlacement() {
        return axiosClient.get('/vocab/placement/latest');
    },

    getPlacementResult(attemptId) {
        return axiosClient.get(`/vocab/placement/${attemptId}`);
    },

    startPlacement() {
        return axiosClient.post('/vocab/placement/start');
    },

    submitPlacement(attemptId, payload) {
        return axiosClient.post(`/vocab/placement/${attemptId}/submit`, payload);
    },

    listReadings(params = {}) {
        return axiosClient.get('/vocab/readings', { params });
    },

    generateReading(payload) {
        return axiosClient.post('/vocab/readings/generate', payload);
    },

    getReadingDetail(readingId) {
        return axiosClient.get(`/vocab/readings/${readingId}`);
    },

    submitReading(readingId, payload) {
        return axiosClient.post(`/vocab/readings/${readingId}/submit`, payload);
    },
};

export default vocabCurriculumApi;
