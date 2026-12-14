import { createAsyncThunk } from '@reduxjs/toolkit';
import { fetchGraphQlData } from '../../../api/api';
import { occurrenceQuery } from '../../../api/queries';
import {
  MapState,
  startNewSearch,
  updateOccurrence,
  setOccurrenceLoading,
} from '../mapSlice';

const emptyFilters: MapState['filters'] = {
  country: { value: [] },
  organization: { value: [] },
  species: { value: [] },
  bionomics: { value: [] },
  insecticide: { value: [] },
  binary_presence: { value: [] },
  abundance_data: { value: [] },
  isLarval: { value: [] },
  isAdult: { value: [] },
  control: { value: [] },
  season: { value: [] },
  timeRange: { value: { start: null, end: null } },
  areaCoordinates: { value: [] },
};

export const getOccurrenceData = createAsyncThunk(
  'map/getOccurrenceData',
  async (_: void, thunkAPI) => {
    // 🚨 MASSIVE SPEED BOOST: Fetch 20,000 items per request
    const numberOfItemsPerResponse = 4000;

    // Start generic loading
    thunkAPI.dispatch(setOccurrenceLoading(true));

    const response = await fetchGraphQlData(
      occurrenceQuery(0, numberOfItemsPerResponse, emptyFilters)
    );

    let siteLocations = response.data.OccurrenceData.items;
    let hasMore = response.data.OccurrenceData.hasMore;
    let responseNumber = numberOfItemsPerResponse;

    // Generate a unique search ID
    const searchID = 'id' + Math.random().toString(16).slice(2);

    // Start new search and initial update
    thunkAPI.dispatch(startNewSearch(searchID));
    thunkAPI.dispatch(updateOccurrence({ data: siteLocations, searchID }));

    // This loop will now only fire 1 or 2 times instead of 40!
    while (hasMore === true) {
      const anotherResponse = await fetchGraphQlData(
        occurrenceQuery(responseNumber, numberOfItemsPerResponse, emptyFilters)
      );

      const moreSiteLocations = anotherResponse.data.OccurrenceData.items;

      // Incrementally update occurrence data
      siteLocations = [...siteLocations, ...moreSiteLocations];
      thunkAPI.dispatch(updateOccurrence({ data: siteLocations, searchID }));

      hasMore = anotherResponse.data.OccurrenceData.hasMore;
      responseNumber += numberOfItemsPerResponse;
    }

    // Stop loading when done
    thunkAPI.dispatch(setOccurrenceLoading(false));
  }
);
