package com.expense.repository;

import com.expense.model.Document;
import com.expense.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByUploaderOrderByUploadedAtDesc(User uploader);
    List<Document> findAllByOrderByUploadedAtDesc();
}
