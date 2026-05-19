package com.coursepro.courseshop.dto.admin;

public record AdminDocumentChunkDto(
        Long id,
        Integer chunkIndex,
        String vectorId,
        String content,
        String headerPath,
        String chunkType,
        Integer tokenCount
) {
}
