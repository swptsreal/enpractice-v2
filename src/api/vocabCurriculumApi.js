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
};

export default vocabCurriculumApi;
